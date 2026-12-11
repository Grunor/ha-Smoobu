"""Asynchroner Client für die Smoobu-API mit HMAC-SHA256-Signatur.

Warum eigener Client statt `rest:`-Integration:
Smoobu hat die alte Authentifizierung per `Api-Key`-Header zum 31.10.2026
abgeschaltet. Jede Anfrage muss jetzt einzeln signiert werden
(Zeitstempel + Nonce + Body-Hash). Das kann die REST-Integration von HA
nicht, weil Jinja keine HMAC-Funktion kennt.

Signatur laut docs.smoobu.com:
    canonical = METHOD \n PATH \n QUERY \n TIMESTAMP \n NONCE \n BODY_SHA256_HEX \n API_KEY
    X-Signature = base64(HMAC_SHA256(secret, canonical))
QUERY: Parameter alphabetisch sortiert, Schlüssel und Werte RFC-3986-kodiert,
ohne führendes "?". Die URL wird mit exakt derselben Query gesendet,
damit Signatur und Anfrage garantiert übereinstimmen.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import uuid
from datetime import UTC, datetime
from typing import Any
from urllib.parse import quote

import aiohttp
from yarl import URL

from .const import API_BASE_URL

_LOGGER = logging.getLogger(__name__)

# SHA-256 des leeren Strings (GET-Anfragen ohne Body).
EMPTY_BODY_HASH = hashlib.sha256(b"").hexdigest()

REQUEST_TIMEOUT = aiohttp.ClientTimeout(total=30)
# Schutz gegen Endlosschleifen bei der Seitenabfrage: 100 × 100 = 10.000 Einträge je Abfrage.
# (bis v1.17.0b2: 20 Seiten = 2.000 – bei vielen Jahren Historie oder mehreren Wohnungen zu knapp)
MAX_PAGES = 100
PAGE_SIZE = 100  # Maximum laut API


class SmoobuError(Exception):
    """Allgemeiner API-Fehler. v1.18.0: HTTP-Status und Antwort (JSON) für gezielte Reaktionen (z. B. Pflichtfelder)."""

    def __init__(self, message: str = "", status: int | None = None, payload: Any = None) -> None:
        super().__init__(message)
        self.status = status
        self.payload = payload


def date_spec(start: str, end: str) -> str:
    """v1.18.0: Smoobu-Datumsangabe für /api/rates – einzelner Tag ohne Doppelpunkt, sonst „von:bis“ (inklusive)."""
    return start if start == end else f"{start}:{end}"


# v1.18.0: Platzhalter für Sperrzeiten, falls das Smoobu-Konto Gastdaten als Pflicht verlangt.
# E-Mail mit reservierter Domain example.com (RFC 2606) – nie zustellbar, es geht also nichts raus.
BLOCK_PLACEHOLDERS: dict[str, Any] = {
    "firstName": "Sperre", "lastName": "Home Assistant", "email": "sperre@example.com", "phone": "0000000000",
    "notice": "Gesperrt über Home Assistant", "arrivalTime": "16:00", "departureTime": "11:00", "country": "DE",
    "adults": 1, "language": "de",
}
BLOCK_ADDRESS = {"street": "-", "postalCode": "00000", "location": "-"}


def block_missing_fields(err: "SmoobuError") -> list[str]:
    """Feldnamen aus einer 400-Antwort mit validation_messages (leer = kein Pflichtfeld-Fehler)."""
    p = getattr(err, "payload", None)
    if getattr(err, "status", None) != 400 or not isinstance(p, dict) or not isinstance(p.get("validation_messages"), dict):
        return []
    return list(p["validation_messages"])


def block_placeholders(missing: list[str], body: dict[str, Any]) -> dict[str, Any]:
    """Nur die verlangten Felder füllen; Adressfelder als Objekt `address` (Smoobu-Format)."""
    out: dict[str, Any] = {}
    addr = {}
    for key in missing:
        base = key.split(".")[-1]
        if base in BLOCK_PLACEHOLDERS:
            out[base] = BLOCK_PLACEHOLDERS[base]
        elif base in BLOCK_ADDRESS or base == "address":
            addr.update(BLOCK_ADDRESS if base == "address" else {base: BLOCK_ADDRESS[base]})
    if addr:
        out["address"] = {**BLOCK_ADDRESS, **addr}
    if not out:  # unbekannte Pflichtfelder → alle Platzhalter (lieber einmal zu viel als gar keine Sperre)
        out = {**BLOCK_PLACEHOLDERS, "address": dict(BLOCK_ADDRESS)}
    return {k: v for k, v in out.items() if k not in body}


class SmoobuAuthError(SmoobuError):
    """Schlüssel ungültig, Signatur falsch oder fehlende Berechtigung (401/403)."""


class SmoobuRateLimitError(SmoobuError):
    """Ratenlimit überschritten (429, 700 Anfragen/Minute)."""


class SmoobuConnectionError(SmoobuError):
    """Netzwerk- oder Zeitüberschreitungsfehler."""


def _rfc3986(value: str) -> str:
    """RFC-3986-Kodierung: nur A-Z a-z 0-9 - _ . ~ bleiben unverändert."""
    return quote(value, safe="-_.~")


def _format_value(value: Any) -> str:
    """Python-Werte so umwandeln, wie Smoobu sie erwartet (bool → true/false)."""
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def build_query(params: dict[str, Any] | None) -> str:
    """Kanonische Query: sortiert, kodiert, None-Werte entfallen."""
    if not params:
        return ""
    items = [
        (_rfc3986(str(key)), _rfc3986(_format_value(val)))
        for key, val in params.items()
        if val is not None
    ]
    items.sort()
    return "&".join(f"{key}={val}" for key, val in items)


def sign(
    secret: str,
    api_key: str,
    method: str,
    path: str,
    query: str,
    timestamp: str,
    nonce: str,
    body_hash: str,
) -> str:
    """Base64-kodierte HMAC-SHA256-Signatur über den kanonischen String."""
    canonical = "\n".join(
        [method.upper(), path, query, timestamp, nonce, body_hash, api_key]
    )
    digest = hmac.new(
        secret.encode("utf-8"), canonical.encode("utf-8"), hashlib.sha256
    ).digest()
    return base64.b64encode(digest).decode("ascii")


class SmoobuClient:
    """Dünner Client für die benötigten Smoobu-Endpunkte."""

    def __init__(
        self,
        session: aiohttp.ClientSession,
        api_key: str,
        api_secret: str,
        base_url: str = API_BASE_URL,
    ) -> None:
        self._session = session
        self._api_key = api_key.strip()
        self._api_secret = api_secret.strip()
        self._base_url = base_url.rstrip("/")
        # Rückruf nach erfolgreich gesendeter Nachricht (v1.13.0): der Coordinator
        # verwirft damit den Antwortstatus-Cache der Buchung („offen“ → beantwortet).
        self.on_message_sent: Any = None

    # ------------------------------------------------------------------
    # Kern: signierte Anfrage
    # ------------------------------------------------------------------
    async def request(
        self,
        method: str,
        path: str,
        params: dict[str, Any] | None = None,
        body: dict[str, Any] | None = None,
    ) -> Any:
        """Signierte Anfrage senden und JSON (oder None bei 204) zurückgeben."""
        query = build_query(params)
        # Body exakt so serialisieren, wie er gehasht wird (kompakt, UTF-8).
        body_bytes = (
            json.dumps(body, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
            if body is not None
            else b""
        )
        body_hash = hashlib.sha256(body_bytes).hexdigest() if body_bytes else EMPTY_BODY_HASH
        # Zeitstempel ohne Millisekunden mit "Z" – Format wie im Doku-Beispiel.
        timestamp = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        nonce = str(uuid.uuid4())  # Darf nie wiederverwendet werden.

        headers = {
            "X-API-Key": self._api_key,
            "X-Timestamp": timestamp,
            "X-Nonce": nonce,
            "X-Signature": sign(
                self._api_secret,
                self._api_key,
                method,
                path,
                query,
                timestamp,
                nonce,
                body_hash,
            ),
            "Accept": "application/json",
            "Cache-Control": "no-cache",
        }
        if body is not None:
            headers["Content-Type"] = "application/json"

        # encoded=True: yarl darf die bereits kodierte Query nicht verändern,
        # sonst stimmt die Signatur nicht mehr.
        url = URL(f"{self._base_url}{path}{'?' + query if query else ''}", encoded=True)

        try:
            async with self._session.request(
                method,
                url,
                headers=headers,
                data=body_bytes if body is not None else None,
                timeout=REQUEST_TIMEOUT,
            ) as resp:
                text = await resp.text()
                if resp.status in (401, 403):
                    raise SmoobuAuthError(f"{resp.status}: {text[:300]}")
                if resp.status == 429:
                    raise SmoobuRateLimitError(
                        f"Ratenlimit erreicht (Retry-After: "
                        f"{resp.headers.get('X-RateLimit-Retry-After')})"
                    )
                if resp.status >= 400:
                    try:
                        payload = json.loads(text)
                    except ValueError:
                        payload = None
                    raise SmoobuError(f"{method} {path} → {resp.status}: {text[:300]}", resp.status, payload)
                if resp.status == 204 or not text:
                    return None
                try:
                    return json.loads(text)
                except ValueError as err:
                    raise SmoobuError(f"Ungültiges JSON von {path}: {text[:200]}") from err
        except (aiohttp.ClientError, asyncio.TimeoutError) as err:
            raise SmoobuConnectionError(f"{method} {path}: {err}") from err

    # ------------------------------------------------------------------
    # Endpunkte
    # ------------------------------------------------------------------
    async def get_me(self) -> dict[str, Any]:
        """Benutzerprofil (id, name, email) – dient auch als Schlüsseltest."""
        return await self.request("GET", "/api/me") or {}

    async def get_apartments(self) -> list[dict[str, Any]]:
        """Liste der Wohnungen (id, name)."""
        data = await self.request("GET", "/api/apartments") or {}
        return list(data.get("apartments", []))

    async def get_apartment(self, apartment_id: int) -> dict[str, Any]:
        """Details einer Wohnung (Adresse, Zimmer, Ausstattung, Preise …)."""
        return await self.request("GET", f"/api/apartments/{apartment_id}") or {}

    async def get_reservations(self, **filters: Any) -> list[dict[str, Any]]:
        """Alle Buchungen zu den Filtern, über alle Seiten.

        Filter wie in der API, z. B. arrivalFrom, arrivalTo, departureFrom,
        departureTo, apartmentId, showCancellation, excludeBlocked,
        includePriceElements (Datumswerte als YYYY-MM-DD).
        """
        bookings: list[dict[str, Any]] = []
        page = 1
        while page <= MAX_PAGES:
            params = {**filters, "page": page, "pageSize": PAGE_SIZE}
            data = await self.request("GET", "/api/reservations", params=params) or {}
            bookings.extend(data.get("bookings", []))
            page_count = int(data.get("page_count") or 1)
            if page >= page_count:
                break
            if page >= MAX_PAGES:
                # Nie still abschneiden: sonst fehlen Umsätze/Buchungen, ohne dass es auffällt
                _LOGGER.warning(
                    "Smoobu liefert %s Seiten (à %s) für %s – nur die ersten %s wurden geladen, "
                    "ältere Buchungen fehlen in den Auswertungen. Historie in den Optionen verkürzen.",
                    page_count, PAGE_SIZE, filters, MAX_PAGES,
                )
                break
            page += 1
        return bookings

    async def get_reservation(self, reservation_id: int) -> dict[str, Any]:
        """Einzelbuchung inkl. firstname/lastname, Kurtaxe, Preisdetails."""
        return await self.request("GET", f"/api/reservations/{reservation_id}") or {}

    async def get_guest(self, guest_id: int | str) -> dict[str, Any]:
        """v1.22.0b1: Gast-Datensatz (Anschrift steht nur hier, nicht in der Buchung – Issue #26)."""
        return await self.request("GET", f"/api/guests/{guest_id}") or {}

    async def get_messages(
        self, reservation_id: int, only_related_to_guest: bool = True
    ) -> list[dict[str, Any]]:
        """Nachrichten einer Buchung (alle Seiten)."""
        messages: list[dict[str, Any]] = []
        page = 1
        while page <= MAX_PAGES:
            data = (
                await self.request(
                    "GET",
                    f"/api/reservations/{reservation_id}/messages",
                    params={"page": page, "onlyRelatedToGuest": only_related_to_guest},
                )
                or {}
            )
            messages.extend(data.get("messages", []))
            if page >= int(data.get("page_count") or 1):
                break
            page += 1
        return messages

    async def send_message(
        self,
        reservation_id: int,
        message: str,
        subject: str | None = None,
        to_host: bool = False,
        internal: bool = False,
    ) -> None:
        """Nachricht an Gast (Standard) oder als Host-Notiz senden."""
        body: dict[str, Any] = {"messageBody": message}
        if subject:
            body["subject"] = subject
        if to_host:
            body["internal"] = internal
            path = f"/api/reservations/{reservation_id}/messages/send-message-to-host"
        else:
            path = f"/api/reservations/{reservation_id}/messages/send-message-to-guest"
        await self.request("POST", path, body=body)
        if self.on_message_sent:
            self.on_message_sent(int(reservation_id))

    async def get_rates(
        self, apartment_id: int, start_date: str, end_date: str
    ) -> dict[str, dict[str, Any]]:
        """Tagespreise/Mindestaufenthalt/Verfügbarkeit einer Wohnung.

        Antwort von Smoobu: {"data": {"<aptId>": {"YYYY-MM-DD": {price,
        min_length_of_stay, available}}}} → hier nur das innere Dict.
        """
        data = (
            await self.request(
                "GET",
                "/api/rates",
                params={
                    "apartments[]": apartment_id,
                    "start_date": start_date,
                    "end_date": end_date,
                },
            )
            or {}
        )
        return (data.get("data") or {}).get(str(apartment_id)) or {}

    # --- Schreibende Aktionen (ab v1.9.0) -------------------------------
    async def create_reservation(self, body: dict[str, Any]) -> dict[str, Any]:
        """Buchung oder Sperrzeit anlegen (POST /api/reservations).

        Pflichtfelder laut Smoobu: arrivalDate, departureDate, apartmentId, channelId.
        Eine Sperrzeit ist eine Buchung über den Kanal „Blocked channel“.
        """
        return await self.request("POST", "/api/reservations", body=body) or {}

    async def create_block(self, body: dict[str, Any]) -> dict[str, Any]:
        """v1.18.0: Sperrzeit anlegen – zuerst ohne Gastdaten; verlangt das Konto Pflichtfelder (Smoobu-Einstellung
        „Formularinhalt“ des Buchungstools, Fehler 400 „isEmpty“), genau diese mit neutralen Platzhaltern ergänzen und
        einmal erneut senden (Rückmeldung Betreiber 20.11.2026: Sperren scheiterte an firstName/lastName/email/phone)."""
        try:
            return await self.create_reservation(body)
        except SmoobuError as err:
            missing = block_missing_fields(err)
            if not missing:
                raise
            return await self.create_reservation({**block_placeholders(missing, body), **body})

    async def check_availability(self, customer_id: int, arrival: str, departure: str, apartment_id: int,
                                 guests: int | None = None) -> dict[str, Any]:
        """v1.20.0b6: Verfügbarkeit und Preis laut Buchungstool (POST /booking/checkApartmentAvailability).

        Liefert {availableApartments, prices: {id: {price, currency}}, errorMessages: {id: {...}}} – Preis inkl.
        der Regeln des Buchungstools (z. B. Endreinigung, Personen), Grundlage für den Preisvorschlag."""
        body: dict[str, Any] = {"arrivalDate": arrival, "departureDate": departure, "apartments": [apartment_id],
                                "customerId": customer_id}
        if guests:
            body["guests"] = guests
        return await self.request("POST", "/booking/checkApartmentAvailability", body=body) or {}

    async def update_reservation(self, reservation_id: int, body: dict[str, Any]) -> dict[str, Any]:
        """Buchung ändern (PUT /api/reservations/{id}), z. B. arrivalTime, departureTime, notice."""
        return await self.request("PUT", f"/api/reservations/{reservation_id}", body=body) or {}

    async def delete_reservation(self, reservation_id: int) -> None:
        """Buchung stornieren bzw. Sperrzeit löschen (DELETE /api/reservations/{id})."""
        await self.request("DELETE", f"/api/reservations/{reservation_id}")

    async def set_rate_operations(self, apartment_id: int, operations: list[dict[str, Any]]) -> dict[str, Any]:
        """v1.18.0: mehrere Preis-/Mindestaufenthalt-Operationen in einem Aufruf (POST /api/rates).

        operations = [{"dates": ["YYYY-MM-DD:YYYY-MM-DD", …], "daily_price": …, "min_length_of_stay": …}]
        """
        if not operations:
            return {}
        body = {"apartments": [apartment_id], "operations": operations}
        return await self.request("POST", "/api/rates", body=body) or {}

    async def set_rates(
        self,
        apartment_id: int,
        start_date: str,
        end_date: str,
        price: float | None = None,
        min_stay: int | None = None,
    ) -> dict[str, Any]:
        """Preis und/oder Mindestaufenthalt für einen Zeitraum setzen (POST /api/rates).

        Smoobu überträgt die Werte an alle verbundenen Portale.
        Format laut Smoobu: dates = ["YYYY-MM-DD:YYYY-MM-DD"] (beide inklusive), ein einzelner Tag als
        "YYYY-MM-DD" – „T:T“ lehnt Smoobu mit 422 „Date range … is invalid“ ab (v1.18.0).
        """
        operation: dict[str, Any] = {"dates": [date_spec(start_date, end_date)]}
        if price is not None:
            operation["daily_price"] = price
        if min_stay is not None:
            operation["min_length_of_stay"] = min_stay
        body = {"apartments": [apartment_id], "operations": [operation]}
        return await self.request("POST", "/api/rates", body=body) or {}

    # --- Webhook-Verwaltung ---------------------------------------------
    async def list_webhooks(self) -> list[dict[str, Any]]:
        data = await self.request("GET", "/api/users/webhooks") or {}
        return list(data.get("webhooks", []))

    async def create_webhook(self, url: str) -> dict[str, Any]:
        return await self.request("POST", "/api/users/webhooks", body={"webhookUrl": url}) or {}

    async def delete_webhook(self, webhook_id: int | str) -> None:
        await self.request("DELETE", f"/api/users/webhooks/{webhook_id}")
