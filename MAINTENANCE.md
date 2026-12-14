# Ma petite cagnotte : guide de maintenance

> ⚠️ **Ce dépôt est public.** N'écris jamais dans ce fichier, ni ailleurs dans le dépôt : mot de passe, code PIN, adresse e-mail, clé secrète, ni prénom ou âge d'enfant.

Dernière mise à jour : 6 décembre 2026 (fin de la phase 6).

---

## 1. En bref

**Ma petite cagnotte** est une appli familiale : chaque personnage (parent ou enfant) a des missions quotidiennes à cocher et gagne des centimes virtuels dans sa cagnotte.

- **Adresse publique** : https://alex-bchf.github.io/ma-petite-cagnotte/
- **Dépôt GitHub** : `Alex-BCHF/ma-petite-cagnotte` (public)
- **Base de données** : projet Supabase `ma-petite-cagnotte` (offre gratuite)
- **Accès** : un seul compte « famille » (adresse e-mail et mot de passe à retrouver dans ton gestionnaire de mots de passe). Les inscriptions sont fermées.
- **Espace parents** : protégé par un code PIN à 4 chiffres (stocké brouillé dans la base).
- **Installation** : appli web installable (PWA) sur l'écran d'accueil de l'iPhone et de la tablette.

---

## 2. Comment ça marche (règles de fonctionnement)

- Les montants sont toujours des **centimes entiers**. Le fuseau de référence est **Europe/Paris**.
- Une mission est **cochée pour le jour en cours**. Elle redevient « à faire » le lendemain à minuit (heure de Paris). La cagnotte et l'historique ne bougent pas.
- La **cagnotte est stockée sur le personnage**. Cocher, décocher et retirer de l'argent mettent à jour la cagnotte et l'historique **d'un seul bloc** (fonctions SQL), donc ils ne peuvent pas se contredire.
- Modifier ou supprimer une mission **ne change jamais** les cagnottes ni l'historique déjà acquis. Décocher retire exactement le gain obtenu à l'époque.
- L'**historique ne peut ni être modifié ni être effacé** depuis l'appli. Les types de mouvements sont : `gain`, `annulation`, `retrait`.
- Un personnage peut être **archivé** (jamais supprimé). Il reste toujours au moins un personnage actif.
- **Synchronisation en direct** : un changement fait sur un appareil apparaît sur les autres en une seconde environ (Supabase Realtime). Rien ne se rafraîchit pendant que quelqu'un est dans l'espace parents ; la mise à jour se fait en en sortant.
- **Au retour sur l'appli** après plus de 30 secondes, et à chaque changement de jour, les données sont relues.
- **Sans internet** : l'appli s'ouvre avec la **dernière copie des données** (gardée sur l'appareil dans le navigateur, clé `cagnotte-derniere-copie`), en **lecture seule**, avec un bandeau jaune. Elle repasse en mode normal dès que la base est de nouveau joignable. L'espace parents (code PIN) exige internet.
- **Code PIN** : 4 chiffres, vérifié par la base. Après 5 erreurs de suite, accès bloqué pendant 5 minutes.
- **Déconnexion** (espace parents) : elle ne déconnecte que l'appareil en cours et efface sa copie locale.
- Décocher une mission est refusé si la **cagnotte** du personnage deviendrait **négative** (par exemple après un retrait). Une règle de la base (solde_jamais_negatif) garantit en plus qu'une cagnotte ne peut jamais être négative.

---

## 3. Technique

**Technologies** : React + TypeScript + Vite, CSS, Supabase (PostgreSQL, authentification, sécurité par ligne, Realtime), GitHub Actions, GitHub Pages, PWA (`vite-plugin-pwa`).

### Fichiers principaux (dossier `src`)

| Fichier | Rôle |
| --- | --- |
| `App.tsx` | Écran principal, logique générale, synchronisation, mode lecture seule |
| `donnees.ts` | Tout ce qui parle à Supabase (lecture, écriture, fonctions SQL, copie locale) |
| `data.ts` | Types, couleurs, avatars, format des montants |
| `Authentification.tsx` | Écran de connexion famille, accès hors connexion |
| `CodePin.tsx` | Création, saisie et changement du code PIN |
| `EspaceParents.tsx` | Espace parents (missions, personnages, retrait, déconnexion) |
| `GestionPersonnages.tsx`, `AjoutPersonnage.tsx` | Gestion et création des personnages |
| `LigneMission.tsx` | Modifier ou supprimer une mission |
| `RetraitCagnotte.tsx` | Retrait de cagnotte avec motif |
| `Historique.tsx`, `historique.ts` | Historique regroupé par jour |
| `Notifications.tsx`, `notificationsContexte.ts` | Bandeaux d'erreur et bandeau « hors connexion » |
| `supabase.ts` | Connexion à Supabase |
| `*.css` | Styles (`index.css`, `missions.css`, `parents.css`, `gestion.css`, `personnages.css`, `historique.css`, `notifications.css`, `mobile.css`) |

### Autres fichiers importants

- `vite.config.ts` : configuration, dont le plugin PWA (nom, couleurs, icônes).
- `index.html` : titre et réglages pour iPhone.
- `public/logo.svg` : image source de l'icône. Les autres icônes (`pwa-*.png`, `apple-touch-icon-180x180.png`, `favicon.ico`) sont générées avec `npx pwa-assets-generator` (réglages dans `pwa-assets.config.ts`).
- `.github/workflows/deploy.yml` : publication automatique.
- `.env.local` : **privé**, jamais envoyé sur GitHub. Il contient `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.

---

## 4. Base de données (Supabase)

### Tables

| Table | Contenu |
| --- | --- |
| `personnages` | prénom (12 caractères maximum), avatar, couleur, `solde_centimes`, `archive` |
| `missions` | personnage, nom, `recompense_centimes` (au moins 1) |
| `missions_faites` | missions cochées : `mission_id`, `jour` (Paris), `gain_centimes`. Une seule ligne par mission et par jour |
| `mouvements` | historique : personnage, date, libellé, `montant_centimes`, `type` (`gain`, `annulation`, `retrait`) |
| `reglages` | empreinte du code PIN et compteur d'essais. **Table fermée** : accessible uniquement par les fonctions |

Chaque ligne porte un `famille_id` rempli automatiquement avec le compte connecté.

### Fonctions SQL

| Fonction | Rôle |
| --- | --- |
| `basculer_mission(p_mission_id)` | Coche ou décoche une mission du jour, met à jour la cagnotte et l'historique |
| `retirer_cagnotte(p_personnage_id, p_montant, p_motif)` | Retire de l'argent. Renvoie `ok`, `solde_insuffisant`, `montant_invalide`, `motif_requis` ou `introuvable` |
| `pin_est_defini()` | Un code existe-t-il déjà ? |
| `verifier_pin(p_pin)` | Renvoie `ok`, `incorrect`, `bloque` ou `non_defini` |
| `definir_pin(p_nouveau, p_ancien)` | Crée ou change le code (l'ancien est exigé s'il existe) |

### Sécurité (état voulu)

- **Sécurité par ligne activée** sur les 5 tables : chacun ne voit que les lignes de sa famille.
- **Droits** : `authenticated` peut lire, ajouter, modifier et supprimer dans `personnages`, `missions`, `missions_faites`. Sur `mouvements`, **seulement lire et ajouter**. **Aucun droit** pour `anon` (visiteur non connecté) et aucun pour `reglages`.
- **Fonctions** : appelables uniquement par un utilisateur connecté.
- **Inscriptions fermées** (Authentication, réglage « Allow new users to sign up » désactivé).
- **Realtime** activé sur `personnages`, `missions`, `missions_faites`, `mouvements`.

---

## 5. Publication et mises à jour

**Principe** : à chaque envoi (commit puis « Synchroniser ») sur la branche `main`, GitHub construit l'appli et la met en ligne en 1 à 2 minutes. Suivi : onglet **Actions** du dépôt (coche verte = réussi, rond rouge = échec : ouvre l'étape en échec et lis le message).

**Réglages en place**

- GitHub, Settings, Pages : source **GitHub Actions**.
- GitHub, Settings, Secrets and variables, Actions : secrets `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé **publique** uniquement).
- La construction utilise `npm run build -- --base=/ma-petite-cagnotte/`.

**Modifier l'appli**

1. Ouvre le Codespace depuis github.com.
2. Modifie le code. Aperçu : `npm run dev`.
3. Vérifie la construction : `npm run build` (aucune erreur rouge).
4. Commit, puis « Synchroniser » : la publication démarre toute seule.
5. Sur les appareils, l'appli installée se met à jour seule ; il faut parfois la fermer et la rouvrir une ou deux fois.

Le Codespace ne sert qu'à modifier le code : l'appli publiée fonctionne sans lui.

---

## 6. Sauvegarde

Le **plan gratuit de Supabase n'a pas de sauvegarde automatique**. Si des données sont perdues ou abîmées, personne n'en garde de copie.

**Une fois par mois** (rappel dans Google Agenda) :

1. Supabase, **Table Editor**.
2. Pour `personnages`, `missions`, `missions_faites` et `mouvements` : **Export**, puis **Export to CSV**.
3. Range les fichiers dans un dossier daté (par exemple « Cagnotte - sauvegarde 2027-01 »).

**Historique lisible** (SQL Editor, puis bouton de téléchargement du résultat) :

```sql
select p.prenom, m.date_iso, m.type, m.libelle, m.montant_centimes
from public.mouvements m
join public.personnages p on p.id = m.personnage_id
order by m.date_iso;
```

**Pause de Supabase** : un projet gratuit inutilisé pendant une semaine est mis en pause. Au retour : tableau de bord Supabase, **Restore project** (possible jusqu'à un an après la pause). Le premier chargement peut alors durer une minute.

---

## 7. Dépannage

### Que faire si...

| Symptôme | Cause probable | Que faire |
| --- | --- | --- |
| « Impossible de charger les données » | Pas d'internet, ou projet Supabase en pause | Vérifie la connexion ; sinon Supabase, **Restore project** |
| « permission denied for table … » | Un droit manque sur une table | Reprends la section « Sécurité » ci-dessus et les requêtes de contrôle (section 8) |
| Bandeau jaune « dernières données connues » | Base injoignable | Attends : retour automatique. Sinon vérifie Supabase |
| Le site affiche 404 après une publication | Publication en cours | Attends 1 à 2 minutes, puis recharge |
| Rond rouge dans l'onglet Actions | Erreur de construction | Ouvre l'étape en échec et lis le message |
| L'appli installée montre une vieille version | Mise à jour pas encore appliquée | Ferme-la et rouvre-la une ou deux fois |
| Écran de connexion alors qu'on est déjà connecté | Session expirée ou appareil déconnecté | Reconnecte-toi avec le compte famille |

### Requêtes utiles (Supabase, SQL Editor)

**Code PIN bloqué** (5 erreurs de suite) : débloquer tout de suite.

```sql
update public.reglages set echecs_pin = 0, bloque_jusqua = null;
```

**Code PIN oublié** : l'appli demandera d'en choisir un nouveau à la prochaine ouverture de l'espace parents.

```sql
update public.reglages set pin_hash = null, echecs_pin = 0, bloque_jusqua = null;
```

**Remettre les compteurs à zéro** (sans toucher aux personnages ni aux missions). ⚠️ Efface définitivement tout l'historique :

```sql
delete from public.mouvements;
delete from public.missions_faites;
update public.personnages set solde_centimes = 0;
```

**Tout vider** (personnages, missions, historique). ⚠️ Définitif. Ne touche ni au compte ni au code PIN :

```sql
truncate public.mouvements, public.missions_faites, public.missions, public.personnages
restart identity;
```

---

## 8. Contrôles de santé

**Cohérence** : les deux colonnes doivent être égales sur chaque ligne (à condition d'être parti de 0,00 € et de n'avoir rien modifié à la main).

```sql
select p.prenom,
       p.solde_centimes,
       coalesce(sum(m.montant_centimes), 0) as total_historique
from public.personnages p
left join public.mouvements m on m.personnage_id = p.id
group by p.id, p.prenom, p.solde_centimes
order by p.id;
```

**Sécurité par ligne** : 5 tables, toutes à `true`.

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

**Droits** : `authenticated` seulement (`DELETE, INSERT, SELECT, UPDATE` sur `missions`, `missions_faites`, `personnages` ; `INSERT, SELECT` sur `mouvements`), aucune ligne pour `anon` ni pour `reglages`.

```sql
select table_name, grantee,
       string_agg(privilege_type, ', ' order by privilege_type) as droits
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated')
group by table_name, grantee
order by table_name, grantee;
```

Si ces droits sont incorrects, les rétablir :

```sql
revoke all on public.personnages, public.missions, public.missions_faites, public.mouvements
  from anon, authenticated;

grant select, insert, update, delete
  on public.personnages, public.missions, public.missions_faites
  to authenticated;

grant select, insert on public.mouvements to authenticated;
```

**Fonctions** : `visiteur_peut = false` et `connecte_peut = true` pour les 5 fonctions.

```sql
select p.proname as fonction,
       has_function_privilege('anon', p.oid, 'execute') as visiteur_peut,
       has_function_privilege('authenticated', p.oid, 'execute') as connecte_peut
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('basculer_mission', 'retirer_cagnotte', 'pin_est_defini',
                    'verifier_pin', 'definir_pin')
order by p.proname;
```

---

## 9. Règles d'or

1. **Ne jamais supprimer le compte famille** dans Supabase (Authentication, Users) : toutes les données lui sont rattachées, elles seraient **toutes effacées**.
2. **Ne jamais utiliser ni publier la clé « secret » ou « service_role »** de Supabase. Seule la clé publique est utilisée par l'appli.
3. **Ne jamais envoyer `.env.local` sur GitHub.**
4. **Ne pas modifier à la main les tables** dans le Table Editor : cela peut désynchroniser les cagnottes et l'historique. Utilise l'appli ou les requêtes documentées ici.
5. **Sauvegarder avant toute opération destructive** (remise à zéro, suppression).
6. Garder la **double protection** des comptes (validation en deux étapes sur le compte qui ouvre GitHub), et un code PIN non devinable.

---

## 10. Pistes non réalisées

Ces idées ont été évoquées mais **ne sont pas développées** :

- un **solde de départ** saisissable dans l'appli (visible dans l'historique) ;
- une **sauvegarde automatique** hebdomadaire (plus technique, à étudier) ;
- un rappel de sauvegarde par GitHub : déconseillé, car les tâches planifiées d'un dépôt public sont désactivées après 60 jours sans activité.

---

## 11. Reprendre le travail avec Claude

Colle ceci au début d'une nouvelle conversation :

> On reprend le projet « Ma petite cagnotte » (appli familiale React + TypeScript + Supabase, publiée sur GitHub Pages). Les phases 1 à 6 sont terminées. Le fichier `MAINTENANCE.md` du dépôt décrit l'architecture, la base et les dépannages. Voici ce que je veux faire : […]. Je suis débutant : avance étape par étape, donne-moi les fichiers complets à copier-coller avec leur nom et leur emplacement, et vérifie chaque étape avant la suivante.

Joins aussi, si besoin, le fichier concerné (colle son contenu en indiquant son nom).