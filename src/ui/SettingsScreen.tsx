import { useState } from "react";
import { getStore, useAppState } from "../app/store.ts";
import { toggleOnTop } from "../app/window-mode.ts";
import { pickTextFile, saveTextFile, SHORTCUTS } from "../platform/platform.ts";
import { Toggle } from "./common.tsx";
import { collectorLabel } from "./TitleBar.tsx";

export function SettingsScreen() {
  const store = getStore();
  const profile = useAppState((state) => state.profile)!;
  const profiles = useAppState((state) => state.profiles);
  const settings = useAppState((state) => state.settings);
  const collector = useAppState((state) => state.collector);
  const meta = useAppState((state) => state.index!.catalog.meta);
  const unmatched = useAppState((state) => state.index!.catalog.unmatched.length);
  const [newProfile, setNewProfile] = useState("");
  const label = collectorLabel(collector);
  const snapshot = collector.kind === "ok" || collector.kind === "mismatch" || collector.kind === "no_character" ? collector.snapshot : null;
  return (
    <section className="panel">
      <div className="panel-head">
        <span className="eyebrow">Réglages</span>
      </div>
      <div className="panel-body" style={{ padding: "4px 16px 20px" }}>
        <div className="settings-grid">
          <div className="settings-card">
            <div className="eyebrow">Profil actif</div>
            <h3>{profile.name}</h3>
            <div className="field">
              <label htmlFor="profile-name">Nom du profil</label>
              <input id="profile-name" key={`name-${profile.id}`} defaultValue={profile.name} onBlur={(event) => void store.updateProfile({ name: event.target.value.trim() || profile.name })} />
            </div>
            <div className="field">
              <label htmlFor="profile-level">Niveau du personnage (saisi à la main)</label>
              <input
                id="profile-level"
                key={`level-${profile.id}`}
                type="number"
                min={1}
                max={200}
                defaultValue={profile.characterLevel ?? ""}
                onBlur={(event) => {
                  const value = Number(event.target.value);
                  void store.updateProfile({ characterLevel: event.target.value && value > 0 ? Math.min(200, Math.round(value)) : null });
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="profile-server">Serveur associé (collecteur)</label>
              <input id="profile-server" key={`server-${profile.id}`} defaultValue={profile.characterServer ?? ""} onBlur={(event) => void store.updateProfile({ characterServer: event.target.value.trim() || null })} />
            </div>
            <div className="field">
              <label htmlFor="profile-character">Personnage associé (collecteur)</label>
              <input id="profile-character" key={`char-${profile.id}`} defaultValue={profile.characterName ?? ""} onBlur={(event) => void store.updateProfile({ characterName: event.target.value.trim() || null })} />
            </div>
            <p className="small muted">Le cochage automatique ne s'applique que si le serveur et le personnage actifs de l'API correspondent à ce profil.</p>
          </div>

          <div className="settings-card">
            <div className="eyebrow">Collecteur dofus-price-captor</div>
            <h3 className="row">
              <span className={`dot ${label.tone}`} />
              {label.text}
            </h3>
            <p className="small muted">Lecture de http://127.0.0.1:8000/api/connected-character toutes les 30 secondes. Sans réponse, l'application continue sans cocher automatiquement.</p>
            {snapshot ? (
              <p className="small">
                Personnage actif : <strong>{snapshot.character ?? "?"}</strong> sur <strong>{snapshot.server ?? "?"}</strong> · {snapshot.questIds.length} quêtes terminées
              </p>
            ) : null}
            <div className="row">
              <button type="button" className="btn" onClick={() => void store.syncCollector()}>
                Synchroniser maintenant
              </button>
              {collector.kind === "mismatch" || collector.kind === "no_character" ? (
                <button type="button" className="btn primary" onClick={() => void store.linkCollectorCharacter()}>
                  Associer {snapshot?.character ?? "ce personnage"} à ce profil
                </button>
              ) : null}
            </div>
          </div>

          <div className="settings-card">
            <div className="eyebrow">Profils</div>
            <h3>{profiles.length} profil{profiles.length > 1 ? "s" : ""}</h3>
            {profiles.map((entry) => (
              <div key={entry.id} className="result-row">
                <span className="grow">
                  {entry.name}
                  {entry.characterName ? <span className="small muted"> · {entry.characterName}</span> : null}
                </span>
                {entry.id === profile.id ? (
                  <span className="chip accent">actif</span>
                ) : (
                  <button type="button" className="btn small" onClick={() => void store.selectProfile(entry.id)}>
                    Activer
                  </button>
                )}
                <button
                  type="button"
                  className="btn small danger"
                  disabled={profiles.length <= 1}
                  onClick={() => {
                    if (window.confirm(`Supprimer le profil « ${entry.name} » et toute sa progression ?`)) void store.deleteProfile(entry.id);
                  }}
                >
                  Supprimer
                </button>
              </div>
            ))}
            <div className="row" style={{ marginTop: 10 }}>
              <input value={newProfile} onChange={(event) => setNewProfile(event.target.value)} placeholder="Nom du nouveau profil" />
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  void store.createProfile(newProfile);
                  setNewProfile("");
                }}
              >
                Créer
              </button>
            </div>
          </div>

          <div className="settings-card">
            <div className="eyebrow">Affichage</div>
            <h3>Fenêtre et animations</h3>
            <div className="field">
              <Toggle on={settings.animationsEnabled} onChange={(value) => void store.saveSetting("animationsEnabled", value)} label="Animations" />
            </div>
            <div className="field">
              <Toggle on={settings.alwaysOnTop} onChange={() => void toggleOnTop()} label="Toujours au premier plan" />
            </div>
            <p className="small muted">
              Raccourcis globaux : <span className="kbd">{SHORTCUTS.toggleMini.replace("CommandOrControl", "Ctrl")}</span> mode mini,{" "}
              <span className="kbd">{SHORTCUTS.toggleOnTop.replace("CommandOrControl", "Ctrl")}</span> premier plan. Le mode mini reste toujours au premier plan.
            </p>
          </div>

          <div className="settings-card">
            <div className="eyebrow">Sauvegarde</div>
            <h3>Export et import JSON</h3>
            <p className="small muted">Profils, séries suivies, séries personnelles, quêtes et étapes cochées, notes et historique.</p>
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  const text = await store.exportJson();
                  await saveTextFile(`dofus-todo-companion-${new Date().toISOString().slice(0, 10)}.json`, text);
                  store.toast("Export enregistré dans les téléchargements", "success");
                }}
              >
                Exporter
              </button>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  const text = await pickTextFile();
                  if (text) await store.importJson(text);
                }}
              >
                Importer
              </button>
            </div>
          </div>

          <div className="settings-card">
            <div className="eyebrow">Catalogue</div>
            <h3>Version du jeu {meta.gameVersion}</h3>
            <p className="small muted">Construit le {new Date(meta.builtAt).toLocaleDateString("fr-FR")}.</p>
            <ul className="small muted" style={{ paddingLeft: 18 }}>
              {meta.sources.map((source) => (
                <li key={source.name}>
                  {source.name}
                  {source.readAt ? ` (lu le ${source.readAt.slice(0, 10)})` : ""}
                </li>
              ))}
            </ul>
            <p className="small muted">
              {meta.counts.quests} quêtes · {meta.counts.series} séries · {unmatched} entrées de guides non rapprochées (liste dans docs/sources-check.md).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
