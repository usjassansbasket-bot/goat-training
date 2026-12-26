# Garmin gratuit via intervals.icu (recommandé)
Strava réserve son API aux abonnés payants. intervals.icu est gratuit et reçoit les sorties Garmin directement.
1. GitHub → Settings → Secrets and variables → Actions → **Secrets** : `SUPABASE_ACCESS_TOKEN` (supabase.com/dashboard/account/tokens) et `SUPABASE_PROJECT_REF`.
2. Actions → « Passerelles (intervals.icu, Strava) » se lance tout seul au prochain envoi (ou Run workflow).
3. Crée un compte sur intervals.icu, relie Garmin Connect (Settings → Connections).
4. intervals.icu → Settings → Developer Settings : copie l'API Key et l'Athlete ID.
5. Dans l'appli : Moi → Mes applis de sport → Connecter Garmin (via intervals.icu).

# Brancher Strava (et donc Garmin) sur GOAT Training

Une fois fait, chaque sortie enregistrée sur Strava arrive dans l'appli avec tout son détail :
trace, allure au km, fréquence cardiaque, zones, dénivelé, meilleurs efforts.
Une montre Garmin, Coros ou Suunto reliée à Strava suffit : ses sorties passent par Strava.

**Sans Strava** : Moi → Mes applis de sport → « Importer un fichier de montre » (FIT, GPX ou TCX) donne la même analyse.

Le secret de l'appli Strava ne va **jamais** dans le site : il reste dans Supabase.

## 1. Supabase (si pas déjà fait)
1. Crée un projet sur supabase.com (gratuit).
2. Settings → API : note l'**URL** du projet et la clé **anon public**.
3. Settings → General : note la **Reference ID** (ex. `abcdxyz…`).

## 2. Créer l'appli Strava
1. Va sur strava.com/settings/api.
2. Nom : GOAT Training. Site web : https://usjassansbasket-bot.github.io/goat-training/
3. **Authorization Callback Domain** : `usjassansbasket-bot.github.io`
4. Note le **Client ID** et le **Client Secret**.

## 3. Mettre le secret dans Supabase
Supabase → Edge Functions → Secrets → ajoute :
- `STRAVA_CLIENT_ID` = le Client ID
- `STRAVA_CLIENT_SECRET` = le Client Secret

## 4. Mettre la passerelle en ligne (sans rien installer)
GitHub → dépôt goat-training → Settings → Secrets and variables → Actions :
- onglet **Secrets** :
  - `SUPABASE_ACCESS_TOKEN` : à créer sur supabase.com/dashboard/account/tokens
  - `SUPABASE_PROJECT_REF` : la Reference ID
- onglet **Variables** :
  - `VITE_SUPABASE_URL` : l'URL du projet
  - `VITE_SUPABASE_ANON_KEY` : la clé anon public
  - `VITE_STRAVA_CLIENT_ID` : le Client ID (il n'est pas secret)

Puis Actions → « Passerelle Strava » → Run workflow, et Actions → « Mise en ligne » → Run workflow pour reconstruire le site.

## 5. Se connecter
Dans l'appli : Moi → Mes applis de sport → **Connecter Strava** → Autoriser.
La 1re synchro récupère les 30 derniers jours. Ensuite, à chaque ouverture (au plus une fois par heure) ou avec « Synchroniser ».

## Bon à savoir
- Strava limite à 100 demandes par 15 min : la synchro récupère 15 sorties par passage.
- Une appli Strava « perso » accepte 1 athlète au départ. Pour la partager (copine, amis, parents),
  demande à Strava de relever la limite depuis la page de l'appli (formulaire « Developer Program »).
- Une séance déjà notée à la main le même jour est **complétée** (ton effort ressenti et ton type de séance sont gardés).
- Sans effort noté, il est estimé depuis le cœur (FC max et repos dans Moi → Mes applis de sport).
- Garmin Connect en direct demande un accord professionnel de Garmin : passer par Strava ou par le fichier est la voie simple.
