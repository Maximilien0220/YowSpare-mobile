# YowSpare mobile : les conditions à respecter

*Mise à jour du 02/01/2027. Ce document part de la synthèse générale des conditions Yowyob et
l'applique à YowSpare mobile. Sources : `SSO-CONTRAT (1).md`, `note-aux-developpeurs.md`,
`annonce-2026-12-28.md`, `annonce-utilisateurs.md`, `cahier-sso-applications.pdf`,
`cahier-plans.pdf`, `Yowyob_Guide_Developpeurs_API.pdf`, `external-payment-integration (2).md`
et le guide public <https://auth.yowyob.com/docs/sso>, étape 18.*

L'application permet au personnel d'atelier et de magasin de consulter le stock de pièces de
rechange, d'enregistrer des mouvements, de traiter les demandes de matériel et de réceptionner les
commandes. Elle ne modifie pas la plateforme web.

**Mode de connexion en service : `serveur`.** La déclaration du client public attend un administrateur.
D'ici là, l'application fait comme le site : e-mail et mot de passe, à travers le serveur de YowSpare.

- Les appels vont à `https://spare.yowyob.com/api/kernel/…`. Ce serveur ajoute la clé de
  `yowspare-backend`, qui ne quitte pas le serveur et n'est donc pas dans l'APK.
- Étapes : `discover-contexts`, `select-context`, puis `login/mfa/confirm` si un code est demandé. La
  session se prolonge par `POST /api/auth/refresh`.
- Le mot de passe n'est ni enregistré ni journalisé.
- C'est une solution d'attente : les sections 1, 2 et 5 décrivent la cible, activée par
  `EXPO_PUBLIC_LOGIN_MODE=sso` sans autre changement de code. Les autres sections valent dans les deux
  modes.

---

## 1. Être déclarée comme « application cliente publique »

- YowSpare mobile se déclare comme **client public**, au sens de la RFC 8252.
- Elle **n'embarque aucune clé** (ni `X-Api-Key`, ni `client_secret`) : un APK se décompile. Une clé
  présentée par une application publique est d'ailleurs refusée par le noyau.
- Son `client_id` n'est pas un secret. Il est fixé à la compilation par
  `EXPO_PUBLIC_KERNEL_CLIENT_ID` (`yowspare-mobile` par défaut).

À saisir dans DevStarter, « Mes applications » :

| Champ | Valeur |
| --- | --- |
| Nom | YowSpare mobile |
| Type | Application cliente publique (sans clé) |
| Adresse de retour | `http://127.0.0.1:43117/callback` |
| Services utilisés | Auth, Actor, Organization, File, Product, Inventory, Spare, Tiers (Commercial) |
| Icône | `mobile/assets/icon.png` |

La déclaration et l'adresse de retour attendent la validation d'un administrateur de la plateforme.
**Tant qu'elle n'est pas faite, la connexion est refusée.**

## 2. Se connecter uniquement par code d'autorisation + PKCE

- L'application n'a pas de formulaire de connexion. Les boutons « Se connecter » et « Créer un compte
  Yowyob » ouvrent `https://auth.yowyob.com/authorize` dans le navigateur du téléphone.
- PKCE est en **S256**. Le `state` est contrôlé au retour. Le vérificateur reste en mémoire et n'est
  utilisé qu'une fois.
- L'échange du code se fait sans `client_secret` :

  ```
  POST https://kernel-core.yowyob.com/oauth2/token
  Content-Type: application/x-www-form-urlencoded

  grant_type=authorization_code&client_id=…&code=…&redirect_uri=…&code_verifier=…
  ```

- Le code est valable **60 secondes** et ne sert qu'**une seule fois** : il est échangé dès le retour.
- **Adresse de retour.** Le contrat exige du `https` et ne tolère le `http` que pour `localhost` et
  `127.0.0.1`. L'application écoute donc sur l'adresse locale du téléphone pendant la connexion, ce
  que prévoit la RFC 8252 (section 7.3). Aucune page n'est à ajouter sur la plateforme web. Le port
  est fixe, car l'adresse est comparée à l'identique.

## 3. Appeler le noyau avec les droits de la personne seulement

- Chaque appel porte `X-Client-Id` et `Authorization: Bearer <jeton de la personne>`, **jamais**
  `X-Api-Key`.
- L'organisation et l'agence sont lues par le noyau dans le jeton signé. Les en-têtes
  `X-Tenant-Id`, `X-Organization-Id` et `X-Agency-Id` ne servent que de repli, quand le jeton couvre
  toute l'organisation sans porter d'agence.
- L'application masque une action quand le jeton montre que la personne n'en a pas le droit. Le noyau
  reste le seul à décider.

## 4. Gérer la session

- Les jetons sont gardés dans le stockage sécurisé du téléphone (`expo-secure-store`), jamais dans
  `AsyncStorage`.
- La session se prolonge par `grant_type=refresh_token` sur `POST /oauth2/token`. Le jeton de
  renouvellement **tourne** : le nouveau est enregistré avant tout autre appel, et une seule
  prolongation est en cours à la fois.
- Durées du contrat : 15 minutes pour le jeton d'accès, 14 jours pour le jeton de renouvellement.
- Le périmètre renvoyé à chaque prolongation est repris, car il a pu changer.
- Une coupure de réseau ne ferme pas la session. Seul un refus explicite du noyau le fait.
- Après une déconnexion, la connexion suivante redemande l'identité (`prompt=login`), car la session
  du portail peut rester ouverte dans le navigateur.

## 5. Changer d'organisation ou d'agence

- Changer l'en-tête ne suffit pas : il faut de nouveaux jetons. L'application lit
  `GET /api/auth/me/contexts`, puis appelle `POST /api/auth/switch-context`.
- Une organisation non abonnée est affichée avec son motif et ne peut pas être choisie.
- Si le noyau demande un second facteur (`CONFIRM_MFA`), l'application rouvre le portail avec
  `prompt=select_account`.

## 6. Travailler sans réseau, sans doubler un mouvement

- Le dernier relevé de stock reste consultable hors ligne.
- Un mouvement est d'abord enregistré sur le téléphone avec une référence unique, puis envoyé.
- Après une réponse perdue, l'application cherche cette référence auprès du noyau avant de créer quoi
  que ce soit. Un mouvement n'est donc ni perdu ni enregistré deux fois.

## 7. Respecter le plan et le quota

- `402` : la limite du plan est atteinte. Le message du noyau est affiché tel quel, distinct d'un
  refus de droit.
- `403` : la personne n'a pas le droit, ou l'organisation n'est pas abonnée.
- `429` : le quota de requêtes est atteint. La file d'envoi respecte `Retry-After`.
- Le stock d'une agence est lu en un seul appel quand le noyau le permet, pour ménager le quota.

## 8. Ce que l'application ne fait pas

- **Encaisser.** Elle ne vend rien, et l'abonnement se paie sur KSM. Une session de caisse se crée côté serveur, avec la clé d'une
  application. Un besoin de paiement passerait par un backend.
- **Refaire les écrans de sécurité du compte.** « Sécurité du compte » ouvre
  <https://auth.yowyob.com/compte>.
- **Choisir ses droits ou ses limites.** Ils viennent des rôles et du plan de l'organisation.
- **Approuver une connexion depuis le téléphone.** Cette fonction relève de l'application Yowyob.

## 9. Outillage et mise en ligne

- Le projet suit le modèle `mobile-expo` de DevStarter : Expo, Expo Router, TanStack Query, stockage
  sécurisé, métadonnées `.yowyob`.
- L'APK est produit par le workflow « Application mobile » à chaque envoi sur la branche `mobile`.
- L'APK actuel est signé avec la clé de développement, ce qui suffit pour l'installer et le montrer.
  Une diffusion publique demande une clé de signature propre, gardée hors du dépôt.

## 10. Points à trancher avec l'équipe du noyau

| Sujet | Ce qu'on sait | À faire |
| --- | --- | --- |
| Déclaration du client public | DevStarter demande une session et la validation d'un administrateur. | Déposer la demande avec les valeurs de la section 1, puis indiquer le `client_id` attribué. |
| Service d'accès | Stockman utilise `INVENTORY`. Rien n'est écrit pour YowSpare. | Le demander à un administrateur, après avoir vérifié les souscriptions en cours. |
| Portée du stock par agence | `generalized-inventory` donne toutes les pièces en un appel. La version web lit le solde pièce par pièce. | Vérifier sur un compte réel que les deux donnent les mêmes quantités. La fiche d'une pièce affiche toujours le solde du noyau. |

**Rappel :** le portail s'appelle `auth.yowyob.com`. Ne jamais écrire `yowauth.yowyob.com`, qui
répond 404.
