import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.tsx";
import { AppStore, setStore, startOfToday } from "./app/store.ts";
import { loadCatalog } from "./catalog/catalog-index.ts";
import { collectorFetch, openDb } from "./platform/platform.ts";
import { migrate } from "./storage/db.ts";
import { Repository } from "./storage/repository.ts";
import "./styles.css";

async function bootstrap() {
  const db = await openDb();
  await migrate(db);
  const store = new AppStore({
    repository: new Repository(db),
    loadCatalog: () => loadCatalog(),
    collectorFetch,
    today: startOfToday,
  });
  setStore(store);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  await store.init();
}

bootstrap().catch((error) => {
  document.getElementById("root")!.textContent = `Erreur au démarrage : ${error instanceof Error ? error.message : String(error)}`;
});
