# Documentation technique du CRM Koloni

Ce document explique comment l'application fonctionne et comment la faire évoluer. Il s'adresse à la personne qui reprend le code.

Il ne répète pas les autres documents :

| Besoin                                                     | Document                                                             |
| ---------------------------------------------------------- | -------------------------------------------------------------------- |
| Installer et lancer la base                                | [bdd/postgre/README.md](../bdd/postgre/README.md)                    |
| Installer et lancer l'application, utiliser ses composants | [crm-koloni/README.md](../crm-koloni/README.md)                      |
| Comprendre chaque table et chaque colonne                  | [GLOSSAIRE.md](GLOSSAIRE.md)                                         |
| Connaître le corps attendu par chaque route API            | [AGENTS.md](../AGENTS.md), section 8                                 |
| Connaître les exigences (EF, ENF)                          | [Cahier des charges](../recueil-de-besoin/Cahier%20des%20charges.md) |
| Suivre les conventions de l'équipe                         | [README.md](../README.md), section « Conventions »                   |

## 1. Vue d'ensemble

L'application est un seul projet Nuxt, qui contient l'interface et l'API. Elle lit et écrit dans une base PostgreSQL.

```mermaid
flowchart LR
  N[Navigateur] -->|pages et appels /api| X[Serveur Nuxt]
  X -->|rôle koloni_app| P[(PostgreSQL)]
  P -->|triggers| H[Historique et journal]
```

| Partie                 | Dossier                    | Rôle                                                             |
| ---------------------- | -------------------------- | ---------------------------------------------------------------- |
| Interface              | `crm-koloni/app/`          | Pages, composants et accès à la session                          |
| API                    | `crm-koloni/server/api/`   | Une route par fichier : droits, validation, requêtes SQL         |
| Code commun au serveur | `crm-koloni/server/utils/` | Session, base, droits, validation, erreurs                       |
| Code partagé           | `crm-koloni/shared/`       | Types, codes et libellés utilisés par l'interface et l'API       |
| Base                   | `bdd/postgre/`             | Schéma, vues, triggers, données de test et rôle de l'application |

### Versions

| Outil           | Version | Usage                                  |
| --------------- | ------- | -------------------------------------- |
| Node.js         | 26      | Exécution du serveur                   |
| Bun             | 1.3     | Installation des paquets et scripts    |
| Nuxt            | 4.6     | Interface et API                       |
| Nuxt UI         | 4.13    | Composants d'interface                 |
| nuxt-auth-utils | 0.6     | Session et empreinte des mots de passe |
| postgres        | 4.1     | Requêtes SQL, sans ORM                 |
| zod             | 4.6     | Validation des données reçues          |
| PostgreSQL      | 16      | Base de données, lancée avec Docker    |

Les versions exactes sont dans `crm-koloni/package.json` et `crm-koloni/bun.lock`.

## 2. Parcours d'une requête

Voici ce qui se passe quand un membre change le statut d'une opportunité :

```mermaid
sequenceDiagram
  participant P as Page
  participant R as Route API
  participant B as Base
  P->>R: PATCH /api/opportunites/12/statut
  R->>B: Le compte est-il actif ? A-t-il le droit ?
  B-->>R: Oui
  R->>R: Validation du corps avec zod
  R->>B: Transaction avec l'identifiant du membre
  B->>B: Contraintes, puis trigger d'historique
  B-->>R: Écriture acceptée
  R-->>P: Nouveau statut
```

Une route d'écriture suit donc quatre étapes :

1. **Vérifier l'accès** avec `exigerSession`, `exigerAdmin` ou `exigerActionOpportunite`.
2. **Valider le corps** avec `lireCorps` et un schéma zod.
3. **Écrire** dans `enTransaction`, qui indique à la base quel membre agit.
4. **Traduire un refus de la base** avec `erreurSql`.

## 3. Interface

### Pages

Chaque fichier de `app/pages/` est une page, et son chemin donne son adresse.

| Adresse                                                   | Page                                          | Exigences                           |
| --------------------------------------------------------- | --------------------------------------------- | ----------------------------------- |
| `/`                                                       | Accueil, avec un dashboard en construction    |                                     |
| `/connexion/login`                                        | Connexion                                     | EF-01                               |
| `/opportunites`                                           | Liste des opportunités                        | EF-06                               |
| `/opportunites/nouveau`                                   | Création d'une opportunité                    | EF-04                               |
| `/opportunites/{id}`                                      | Fiche d'une opportunité                       | EF-03, EF-05 à EF-08, EF-15 à EF-20 |
| `/opportunites/{id}/modifier`                             | Modification d'une opportunité                | EF-04, EF-10                        |
| `/consultants`                                            | Membres et profils extérieurs                 | EF-21                               |
| `/profils-exterieurs`                                     | Redirection vers `/consultants`               | EF-21                               |
| `/profils-exterieurs/nouveau`, `/profils-exterieurs/{id}` | Création et fiche d'un profil extérieur       | EF-20                               |
| `/contacts`, `/contacts/nouveau`, `/contacts/{id}`        | Contacts clients                              | EF-19                               |
| `/entreprises/{id}`                                       | Fiche d'une entreprise cliente                | EF-19                               |
| `/technologies/{id}`                                      | Fiche d'une technologie                       | EF-19                               |
| `/profil`                                                 | Profil du membre connecté                     | EF-22                               |
| `/comptes`, `/comptes/nouveau`                            | Comptes des membres, pour les administrateurs | EF-02                               |

### Accès aux pages

Le middleware `app/middleware/authentification.global.ts` s'exécute à chaque changement de page. Il renvoie un visiteur vers la connexion, et un simple membre hors de `/comptes`.

Il ne protège que l'affichage. Les données sont protégées par l'API.

Si la session expire sur une page ouverte, `app/plugins/sessionExpiree.client.ts` ramène le membre à la connexion au premier appel refusé avec 401. Il surveille tous les appels : les pages n'ont rien à faire.

### Composants et données

- L'en-tête de chaque composant de `app/components/` décrit son rôle, ses props et ses événements.
- Les pages lisent l'API avec `useFetch`.
- `useAuth()` donne le membre connecté et son rôle.
- Les couleurs des statuts, des états et des issues sont dans `app/utils/opportunites.ts`. Leur sens est décrit dans la [charte des couleurs](CHARTE-COULEURS.md).

## 4. API

### Routes

Chaque fichier de `server/api/` est une route. Son nom donne l'adresse et la méthode : `contacts/[id].patch.ts` répond à `PATCH /api/contacts/{id}`. Son en-tête donne ses droits et ses erreurs.

| Route                                                    | Rôle                                    | Droits                |
| -------------------------------------------------------- | --------------------------------------- | --------------------- |
| `POST /auth/login`                                       | Ouvrir une session                      | Tout le monde         |
| `POST /auth/logout`                                      | Fermer la session                       | Tout le monde         |
| `GET /health`                                            | Vérifier la connexion à la base         | Tout le monde         |
| `GET`, `PATCH /profil`                                   | Lire ou modifier son profil             | Membre, pour lui-même |
| `PATCH /profil/mot-de-passe`                             | Changer son mot de passe                | Membre, pour lui-même |
| `GET`, `POST /comptes`                                   | Lister ou créer des comptes             | Administrateur        |
| `GET`, `PATCH /comptes/{id}`                             | Lire ou modifier un compte              | Administrateur        |
| `PATCH /comptes/{id}/mot-de-passe`                       | Réinitialiser celui d'un autre membre   | Administrateur        |
| `GET /comptes/compteurs`                                 | Totaux de la page des comptes           | Administrateur        |
| `GET /comptes/mail-utilise`                              | Savoir si un mail est déjà pris         | Administrateur        |
| `GET /consultants`                                       | Lister membres et profils extérieurs    | Membre                |
| `GET`, `POST /contacts`                                  | Lister ou créer des contacts            | Membre                |
| `GET`, `PATCH /contacts/{id}`                            | Lire ou modifier un contact             | Membre                |
| `GET /entreprises`                                       | Lister les entreprises                  | Membre                |
| `GET`, `PATCH /entreprises/{id}`                         | Lire ou modifier une entreprise         | Membre                |
| `GET /familles-technologie`                              | Lister les familles de technologies     | Membre                |
| `GET`, `PATCH /technologies/{id}`                        | Lire ou modifier une technologie        | Membre                |
| `GET`, `POST /profils-exterieurs`                        | Lister ou créer des profils extérieurs  | Membre                |
| `GET`, `PATCH /profils-exterieurs/{id}`                  | Lire ou modifier un profil extérieur    | Membre                |
| `GET`, `POST /opportunites`                              | Lister ou créer des opportunités        | Membre                |
| `GET /opportunites/options`                              | Choix du formulaire d'opportunité       | Membre                |
| `GET /opportunites/{id}`                                 | Fiche complète, fil et actions permises | Membre                |
| `PATCH /opportunites/{id}`                               | Remplacer les champs d'une opportunité  | `modifier`            |
| `PATCH /opportunites/{id}/qualification`                 | Qualifier                               | `qualifier`           |
| `PATCH /opportunites/{id}/statut`                        | Changer le statut, clôturer             | `changerStatut`       |
| `POST /opportunites/{id}/notes`                          | Ajouter une note                        | `ajouterNote`         |
| `POST /opportunites/{id}/contacts`                       | Rattacher un contact                    | `gererContacts`       |
| `DELETE /opportunites/{id}/contacts/{contactId}`         | Détacher un contact                     | `gererContacts`       |
| `POST /opportunites/{id}/positionnement`                 | Se positionner                          | `sePositionner`       |
| `DELETE /opportunites/{id}/positionnement`               | Se désister                             | Membre, pour lui-même |
| `PATCH /opportunites/{id}/positionnements/{membreId}`    | Présenter un membre au client           | Apporteur, moteur     |
| `POST /opportunites/{id}/profils-exterieurs`             | Solliciter un profil extérieur          | `solliciterProfil`    |
| `PATCH /opportunites/{id}/profils-exterieurs/{profilId}` | Changer l'issue d'une sollicitation     | `changerIssue`        |

Les droits écrits en `code` sont des actions, expliquées dans la section 5.

### Utilitaires du serveur

Nuxt importe tout seul les fonctions de `server/utils/`.

| Fichier                                                                    | Contenu                                                           |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `auth.ts`                                                                  | `exigerSession` et `exigerAdmin`                                  |
| `db.ts`                                                                    | `useDb` pour lire, `enTransaction` pour écrire au nom d'un membre |
| `droitsOpportunite.ts`                                                     | Calcul et contrôle des droits sur une opportunité                 |
| `validation.ts`                                                            | `lireCorps`, avec les messages de zod en français                 |
| `erreursSql.ts`                                                            | `erreurSql`, qui traduit un refus de la base en erreur HTTP       |
| `libelles.ts`                                                              | Traduction des codes de la base en libellés                       |
| `contacts.ts`, `membre.ts`, `profilsExterieurs.ts`, `schemaOpportunite.ts` | Règles de validation communes à plusieurs routes                  |

### Codes et libellés

La base stocke des codes (`en_discussion`), l'interface affiche des libellés (« En discussion »). La correspondance est dans `shared/utils/opportunites.ts` pour les opportunités, et dans `shared/types/utilisateur.ts` pour la disponibilité des membres.

### Erreurs

| Code | Sens                                                        |
| ---- | ----------------------------------------------------------- |
| 400  | Donnée invalide ou élément lié introuvable                  |
| 401  | Pas de session, compte désactivé ou identifiants incorrects |
| 403  | Droit insuffisant                                           |
| 404  | Élément introuvable                                         |
| 409  | Doublon, ou règle métier non respectée                      |
| 503  | Base injoignable (`/health` seulement)                      |

Le champ `statusMessage` contient le message en français à afficher.

`erreurSql` choisit ce message d'après le nom de la contrainte violée. Une nouvelle contrainte qui mérite un message clair s'ajoute donc dans la liste `MESSAGES` de `erreursSql.ts`.

## 5. Sécurité et droits

### Connexion

- Un compte se crée par un administrateur. Il n'y a pas d'inscription libre.
- La base ne garde que l'empreinte scrypt du mot de passe.
- Un membre change son mot de passe depuis « Mon profil », en redonnant l'actuel. Un administrateur peut réinitialiser celui d'un autre membre, mais passe par « Mon profil » pour le sien.
- Un mot de passe actuel incorrect renvoie un 400, car l'interface prend un 401 pour une session expirée.
- La session est un cookie chiffré avec une clé dérivée de `NUXT_APP_SECRET`. En production, le cookie ne passe qu'en HTTPS.
- La session dure 2 jours après la connexion, puis il faut se reconnecter. Naviguer ne la prolonge pas, mais modifier son profil la renouvelle. La durée se règle avec `session.maxAge` dans `nuxt.config.ts`.
- Le rôle et l'état du compte sont relus en base à chaque appel. Un compte désactivé perd donc ses accès tout de suite.
- Un mail inconnu prend le même temps qu'un mauvais mot de passe, avec le même message : on ne peut pas deviner quels comptes existent.

### Droits sur une opportunité

Il y a deux rôles, `membre` et `administrateur`. Sur une opportunité, les droits dépendent aussi de la place du membre : apporteur, moteur, preneur ou positionné.

| Action                      | Qui                                                                                                              |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `qualifier`                 | Apporteur, administrateur, si l'opportunité est en Signal et pas encore qualifiée                                |
| `sePositionner`             | Tout membre, en Signal ou en Matching                                                                            |
| `choisirProfils`            | Apporteur, moteur, mais pas l'administrateur                                                                     |
| `solliciterProfil`          | Moteur, administrateur                                                                                           |
| `changerIssue`              | Apporteur, moteur, administrateur                                                                                |
| `changerStatut`, `cloturer` | Apporteur, moteur, administrateur ; membre positionné si le mode de candidature est « Contact direct recruteur » |
| `ajouterNote`               | Tout membre                                                                                                      |
| `gererContacts`, `modifier` | Apporteur, moteur, preneur, administrateur                                                                       |

Changer l'apporteur est réservé à l'apporteur actuel et aux administrateurs.

Ces règles sont dans `calculerActionsAutoriseesOpportunite`. La fiche les renvoie dans `actionsAutorisees` pour masquer les boutons interdits, et l'API les revérifie à chaque écriture.

### Droits de l'application dans la base

L'application se connecte avec le rôle `koloni_app`, qui n'est pas propriétaire des tables :

- il peut lire, ajouter et modifier ;
- il ne peut pas modifier `historique_statut` ni `journal_action` ;
- il ne peut supprimer que le rattachement d'une technologie ou d'un contact à une opportunité, ou d'une technologie à un profil extérieur.

## 6. Base de données

### Tables principales

Ce schéma montre les liens essentiels. Le détail est dans le [glossaire](GLOSSAIRE.md).

```mermaid
erDiagram
  membre ||--o{ opportunite : "apporte"
  entreprise_cliente |o--o{ opportunite : "est le client final"
  entreprise_cliente |o--o{ contact : "emploie"
  opportunite ||--o{ positionnement : "reçoit"
  membre ||--o{ positionnement : "se positionne"
  opportunite ||--o{ profil_exterieur_opportunite : "sollicite"
  profil_exterieur ||--o{ profil_exterieur_opportunite : "est sollicité"
  opportunite ||--o{ opportunite_contact : "concerne"
  contact ||--o{ opportunite_contact : "est rattaché"
  opportunite ||--o{ opportunite_technologie : "demande"
  technologie ||--o{ opportunite_technologie : "est demandée"
  famille_technologie |o--o{ technologie : "regroupe"
  opportunite ||--o{ note : "contient"
  opportunite ||--o{ historique_statut : "garde"
  opportunite |o--o{ journal_action : "garde"
```

### Vues

L'application lit les listes dans des vues (`004_vues.sql`), qui évitent de répéter les jointures.

| Vue                                       | Contenu                                                              |
| ----------------------------------------- | -------------------------------------------------------------------- |
| `opportunite_resume`                      | Opportunités avec client, apporteur et technologies                  |
| `opportunite_ouverture`                   | Date d'ouverture à l'extérieur : qualification + 2 jours calendaires |
| `contact_resume`                          | Contacts avec leur entreprise                                        |
| `profil_exterieur_resume`                 | Profils extérieurs avec technologies et dernière sollicitation       |
| `profil_exterieur_derniere_sollicitation` | Dernière sollicitation de chaque profil                              |
| `membre_resume`                           | Comptes, sans l'empreinte du mot de passe                            |
| `consultant`                              | Membres et profils extérieurs réunis                                 |

### Règles portées par la base

Les contraintes et les triggers s'appliquent à toute écriture, même faite hors de l'application :

- une opportunité non qualifiée ne peut être qu'en Signal, Perdu ou En pause ;
- Signé exige un preneur, son TJM, le nombre de jours et la date de clôture ;
- Perdu exige une raison et une date de clôture, En pause exige une date de relance ;
- on ne se positionne que sur une opportunité en Signal ou en Matching ;
- seul l'apporteur ou un administrateur actif peut qualifier.

### Historique et journal

Les triggers de `005_triggers.sql` remplissent deux tables, sans intervention de l'application :

| Table               | Contenu                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| `historique_statut` | Chaque changement de statut, avec sa date et son auteur                                                     |
| `journal_action`    | Positionnements, présentations, notes, sollicitations, profils extérieurs modifiés, contacts et entreprises |

Le trigger connaît l'auteur grâce à la variable `app.current_membre_id`, posée par `enTransaction`. **Une écriture qui a besoin d'un auteur et n'en trouve pas est refusée.** Pour une écriture directe en SQL :

```sql
BEGIN;
SET LOCAL app.current_membre_id = '1';
UPDATE opportunite SET statut = 'en_discussion' WHERE id = 12;
COMMIT;
```

Toujours utiliser `SET LOCAL` : un `SET` simple garderait l'auteur pour les requêtes suivantes de la connexion.

## 7. Faire évoluer l'application

### Ajouter une route API

1. Créer le fichier dans `server/api/`, avec un nom qui donne l'adresse et la méthode.
2. Écrire son en-tête : rôle, droits et erreurs.
3. Suivre les quatre étapes de la section 2.
4. Ajouter la route au tableau de la section 4, et à `AGENTS.md` si une IA peut s'en servir.

### Ajouter une action sur une opportunité

1. Ajouter son nom au type `ActionOpportunite` dans `droitsOpportunite.ts`.
2. Donner sa règle dans `calculerActionsAutoriseesOpportunite`.
3. La contrôler dans la route avec `exigerActionOpportunite`.
4. Afficher le bouton de la page selon `actionsAutorisees`.

### Ajouter un champ à une opportunité

1. Ajouter la colonne et son `COMMENT ON` dans `002_opportunites.sql`, puis décrire le champ dans le glossaire.
2. L'ajouter à `schemaOpportunite.ts`, puis aux routes de création, de modification et de lecture.
3. L'ajouter à `FormulaireOpportunite.vue` et à la fiche.

La modification remplace toute la fiche : un champ oublié dans le formulaire serait **vidé** à chaque enregistrement.

### Ajouter une valeur à une liste (statut, mode, issue…)

1. Modifier la contrainte `CHECK` de la colonne.
2. Ajouter le code et son libellé dans `shared/utils/opportunites.ts`.
3. Pour un statut, un état ou une issue, ajouter sa couleur dans `app/utils/opportunites.ts`.

### Modifier le schéma de la base

Les scripts SQL ne s'exécutent qu'à la création de la base. En développement, il faut donc la [réinitialiser](../bdd/postgre/README.md#réinitialiser-la-base), ce qui **efface ses données**.

Sur une base qui contient de vraies données, ne jamais réinitialiser : écrire un script `ALTER` séparé, le tester sur une copie, sauvegarder, puis l'appliquer.

### Vérifier son travail

Depuis `crm-koloni/` :

```bash
bun run lint
```

```bash
bun run typecheck
```

Il n'y a pas de tests automatiques : essayer aussi le changement dans l'application, avec un compte administrateur et un compte membre.

## 8. Limites connues

- **Ouverture à l'extérieur :** la date est affichée, mais l'API ne bloque pas une sollicitation faite trop tôt.
- **Journal :** la création et la modification des comptes, la création des profils extérieurs, les technologies et la modification des champs d'une opportunité n'y figurent pas.
- **Connexion :** le nombre d'essais de mot de passe n'est pas limité.
- **Session expirée :** un texte saisi mais pas encore enregistré est perdu au retour à la connexion.
- **Mot de passe oublié :** seul un administrateur peut le réinitialiser, il n'y a pas d'envoi par mail. Rien n'oblige le membre à changer un mot de passe temporaire.
- **Sessions ouvertes :** changer un mot de passe ne ferme pas celles des autres appareils, qui durent jusqu'à 2 jours. Désactiver le compte bloque ses accès tout de suite.
- **Tests :** aucun test automatique ni intégration continue.
- **Migrations :** aucun outil ne met à jour une base existante.
- **Mise en production :** l'installation sur le VPS n'est pas encore faite, et reste à documenter ici.
