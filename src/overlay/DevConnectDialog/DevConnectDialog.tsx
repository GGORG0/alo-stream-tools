import { useState, type FormEvent } from "react";
import { useOBS } from "../../lib/obs/context.ts";
import { DEFAULT_OBS_URL } from "../../lib/obs/useOBSWebSocket.ts";
import css from "./DevConnectDialog.module.css";

export default function DevConnectDialog() {
  const { credentials, status, isConnected, error, connect, disconnect } =
    useOBS();

  const [draftUrl, setDraftUrl] = useState<string | null>(null);
  const [draftPassword, setDraftPassword] = useState<string | null>(null);

  const url = draftUrl ?? credentials?.url ?? DEFAULT_OBS_URL;
  const password = draftPassword ?? credentials?.password ?? "";
  const busy = status === "connecting" || status === "reconnecting";

  if (isConnected) {
    return null;
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setDraftUrl(null);
    setDraftPassword(null);
    void connect({ url, password });
  };

  return (
    <fieldset className={css.devdialog}>
      <legend>OBS (dev only)</legend>
      <form onSubmit={handleSubmit} className={css.form}>
        <label>
          URL{" "}
          <input
            type="url"
            pattern="wss?://.*"
            required
            disabled={busy}
            value={url}
            onChange={(event) => setDraftUrl(event.currentTarget.value)}
          />
        </label>
        <label>
          Password{" "}
          <input
            type="password"
            disabled={busy}
            value={password}
            onChange={(event) => setDraftPassword(event.currentTarget.value)}
          />
        </label>
        <div className={css.actions}>
          <button type="submit" disabled={busy}>
            Connect
          </button>
          {busy && (
            <button type="button" onClick={() => void disconnect()}>
              Cancel
            </button>
          )}
        </div>
        <div>{status}</div>
        {error && (
          <div className={css.error} role="alert">
            {error.message}
          </div>
        )}
      </form>
    </fieldset>
  );
}
