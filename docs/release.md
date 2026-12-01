# Publier une version

L'application de l'amie vérifie au lancement `https://github.com/platypuuus/dofus-todo-companion/releases/latest/download/latest.json`. Elle propose de se mettre à jour dès qu'une version plus récente y est publiée.

## Prérequis, une seule fois

- `gh` est connecté au compte `platypuuus`, et le dépôt `origin` pointe sur `platypuuus/dofus-todo-companion`.
- La clé privée est enregistrée dans `%USERPROFILE%\.tauri\dofus-todo-companion.key`, hors du dépôt. Elle doit être sauvegardée ailleurs : sans elle, plus aucune mise à jour automatique n'est possible. La clé publique correspondante est dans `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`).
- Rust : `%USERPROFILE%\.cargo\bin` doit être dans le `PATH`.

## Publier

Depuis `main`, avec un arbre propre et les vérifications au vert :

```
npm run release -- 0.3.0 "Notes visibles dans la release"
```

Le script :

1. met la version dans `package.json`, `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml` ;
2. lance `tauri build`, qui produit l'installeur NSIS et sa signature ;
3. écrit `latest.json` et l'installeur renommé dans `src-tauri/target/release/publish/<version>/` ;
4. commite `chore(release): v<version>`, pose le tag, pousse `main` et le tag ;
5. crée la release GitHub avec l'installeur et `latest.json`.

Une autre clé que celle par défaut se donne avec `TAURI_SIGNING_PRIVATE_KEY_PATH`, et son mot de passe avec `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.

## Première installation chez l'amie

Elle télécharge une seule fois `dofus-todo-companion_<version>_x64-setup.exe` depuis la page Releases et le lance. Les mises à jour suivantes arrivent par le bandeau de l'application.
