import React, { useEffect, useMemo, useState } from "react";

const DEFAULT_LOCATION = {
  latitude: "",
  longitude: "",
  address: "",
  resolvedAddress: "",
  accuracy: null,
};

function numberOrEmpty(value) {
  if (value === "" || value === null || value === undefined) return "";
  const n = Number(value);
  return Number.isFinite(n) ? n : "";
}

function normalizeLocation(value) {
  if (!value || typeof value !== "object") return { ...DEFAULT_LOCATION };
  return {
    latitude: numberOrEmpty(value.latitude ?? value.lat),
    longitude: numberOrEmpty(value.longitude ?? value.lng ?? value.lon),
    address: String(
      value.address ?? value.resolvedAddress ?? value.displayName ?? value.display_name ?? ""
    ),
    resolvedAddress: String(
      value.resolvedAddress ?? value.address ?? value.displayName ?? value.display_name ?? ""
    ),
    accuracy: value.accuracy ?? null,
  };
}

async function reverseGeocode(latitude, longitude, signal) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&zoom=18&addressdetails=1`,
    {
      signal,
      headers: { "Accept-Language": "en" },
    }
  );

  if (!response.ok) throw new Error("Unable to resolve address");
  const body = await response.json();
  return String(body?.display_name || body?.name || "").trim();
}

export default function LocationPickerModal({
  open,
  isOpen,
  onClose,
  onCancel,
  onSelect,
  onConfirm,
  onSave,
  value,
  initialLocation,
  initialCoordinates,
  title = "Select Location",
}) {
  const visible = open ?? isOpen ?? false;
  const initialValue = useMemo(
    () => normalizeLocation(value || initialLocation || initialCoordinates),
    [value, initialLocation, initialCoordinates]
  );

  const [location, setLocation] = useState(initialValue);
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (visible) {
      setLocation(initialValue);
      setError("");
    }
  }, [visible, initialValue]);

  useEffect(() => {
    if (!visible) return undefined;
    if (!Number.isFinite(Number(location.latitude)) || !Number.isFinite(Number(location.longitude))) {
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setResolving(true);
        const address = await reverseGeocode(
          Number(location.latitude),
          Number(location.longitude),
          controller.signal
        );
        if (address) {
          setLocation((prev) => ({ ...prev, address, resolvedAddress: address }));
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          // Keep coordinates usable even when reverse geocoding fails.
        }
      } finally {
        setResolving(false);
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, location.latitude, location.longitude]);

  if (!visible) return null;

  const close = () => {
    (onClose || onCancel)?.();
  };

  const useCurrentLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Location is not supported in this browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation((prev) => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }));
        setLocating(false);
      },
      (geoError) => {
        setError(geoError?.message || "Unable to get current location.");
        setLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const confirm = () => {
    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setError("Please enter valid latitude and longitude.");
      return;
    }

    const result = {
      latitude,
      longitude,
      lat: latitude,
      lng: longitude,
      address: location.address || location.resolvedAddress || "",
      resolvedAddress: location.resolvedAddress || location.address || "",
      accuracy: location.accuracy ?? null,
      mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${latitude},${longitude}`)}`,
    };

    (onSelect || onConfirm || onSave)?.(result);
    close();
  };

  const mapUrl =
    Number.isFinite(Number(location.latitude)) && Number.isFinite(Number(location.longitude))
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location.latitude},${location.longitude}`)}`
      : "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.48)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        style={{
          width: "min(520px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 14,
          boxShadow: "0 24px 70px rgba(15,23,42,.24)",
          padding: 20,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 18 }}>{title}</h3>
          <button type="button" onClick={close} style={buttonStyle(false)} aria-label="Close">
            ✕
          </button>
        </div>

        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          style={{ ...buttonStyle(true), width: "100%", marginTop: 18 }}
        >
          {locating ? "Getting location..." : "Use Current Location"}
        </button>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16 }}>
          <label style={labelStyle}>
            Latitude
            <input
              type="number"
              step="any"
              value={location.latitude}
              onChange={(event) =>
                setLocation((prev) => ({ ...prev, latitude: event.target.value }))
              }
              style={inputStyle}
            />
          </label>
          <label style={labelStyle}>
            Longitude
            <input
              type="number"
              step="any"
              value={location.longitude}
              onChange={(event) =>
                setLocation((prev) => ({ ...prev, longitude: event.target.value }))
              }
              style={inputStyle}
            />
          </label>
        </div>

        <label style={{ ...labelStyle, marginTop: 14 }}>
          Address
          <textarea
            value={location.address}
            onChange={(event) =>
              setLocation((prev) => ({
                ...prev,
                address: event.target.value,
                resolvedAddress: event.target.value,
              }))
            }
            rows={3}
            placeholder={resolving ? "Finding address..." : "Address"}
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </label>

        {location.accuracy ? (
          <div style={{ marginTop: 8, fontSize: 12, color: "#64748b" }}>
            GPS accuracy: approximately {Math.round(Number(location.accuracy))} m
          </div>
        ) : null}

        {mapUrl ? (
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            style={{ display: "inline-block", marginTop: 10, fontSize: 13 }}
          >
            Open in Google Maps
          </a>
        ) : null}

        {error ? <div style={{ marginTop: 12, color: "#b91c1c", fontSize: 13 }}>{error}</div> : null}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
          <button type="button" onClick={close} style={buttonStyle(false)}>
            Cancel
          </button>
          <button type="button" onClick={confirm} style={buttonStyle(true)}>
            Use Location
          </button>
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #d1d5db",
  borderRadius: 8,
  padding: "10px 11px",
  font: "inherit",
  marginTop: 6,
  outline: "none",
};

const labelStyle = {
  display: "block",
  fontSize: 13,
  fontWeight: 600,
  color: "#334155",
};

function buttonStyle(primary) {
  return {
    border: primary ? "1px solid #111827" : "1px solid #d1d5db",
    background: primary ? "#111827" : "#fff",
    color: primary ? "#fff" : "#111827",
    borderRadius: 8,
    padding: "9px 13px",
    cursor: "pointer",
    font: "inherit",
    fontWeight: 600,
  };
}
