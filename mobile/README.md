# YowSpare mobile

Application Android de YowSpare, en React Native (Expo). Elle suit le modèle `mobile-expo` de
DevStarter et utilise les mêmes comptes et les mêmes données que le site.

Elle appelle l'API à travers le serveur de YowSpare (`https://spare.yowyob.com/api/kernel`), qui ajoute
la clé de l'application `yowspare-backend`. Aucune clé ne se trouve dans l'APK. Quand le client public
`yowspare-mobile` sera validé, `EXPO_PUBLIC_LOGIN_MODE=sso` fera passer la connexion par Yowyob One ID.

Les règles à respecter sont dans [docs/conditions-application-mobile.md](docs/conditions-application-mobile.md).

## Fonctions

- Accueil : ce qui demande une action dans l'agence, puis les pièces à réapprovisionner.
- Stock : recherche, filtres, fiche de pièce, emplacement, seuils et historique.
- Scanner : code-barres ou référence, vers la fiche de la pièce.
- Mouvements : entrée, sortie, transfert et retour d'atelier, y compris sans réseau.
- Inventaires cycliques : comptage dans l'ordre des rayons, écart corrigé par un mouvement de stock.
- Demandes de matériel : création, approbation, refus, remise et retour des pièces.
- Achats : approbation ou refus des commandes, réception partielle ou complète, entrée en stock, fournisseurs.
- Catalogue : création, modification et retrait des pièces, photo, catégories, emplacements, plan de l'entrepôt.
- Suivi : approbations, traçabilité, rapports, planification du réapprovisionnement.
- Organisation : fiche, agences, services, employés, rôles et réglages.
- Devis, ordres de maintenance et exceptions, gardés sur le téléphone : le noyau n'a pas de place pour eux, et le
  site les garde lui aussi dans le navigateur.
- Compte : agence, organisation, langue (français, anglais), affichage clair ou sombre.

Restent sur le site ou sur KSM : la création d'un compte, le paiement de l'abonnement, le logo de
l'organisation et la vue 3D de l'entrepôt.

## Démarrer

```bash
cd mobile
cp .env.example .env
npm install
npx expo run:android
```

Expo Go ne convient pas : la connexion utilise un module natif du projet (`modules/loopback`).

## Vérifier

```bash
npm run typecheck
npm test
```

## Produire l'APK

Le workflow « Application mobile » le construit à chaque envoi sur la branche `mobile`. Il se
télécharge depuis la page de l'exécution. L'identifiant du client public se règle par la variable de
dépôt `KERNEL_CLIENT_ID`.

Sans GitHub Actions, avec Docker : `mobile/scripts/compiler-apk.sh`.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `app/` | Écrans, un fichier par adresse |
| `src/kernel/` | Appels au noyau, erreurs, en-têtes |
| `src/features/` | Session, stock, mouvements, demandes, achats, données d'exemple |
| `src/ui/`, `src/theme/`, `src/i18n/` | Composants, couleurs, textes |
| `modules/loopback/` | Réception du retour de connexion sur 127.0.0.1 |
| `tests/` | Règles métier et reprise après coupure |
