# EDF Energy UK

Tarifs Economy 7 / GoElectric et consommation de votre compte EDF Energy UK (cloud, Royaume-Uni uniquement).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **EDF Energy UK** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Numéro de compte** : votre numéro de compte EDF Energy (`A-12345678`) ;
- **Clé d'API** : la clé de votre compte en ligne (stockée comme un secret) ;
- **Intervalle de rafraîchissement** : fréquence de lecture du compte (5 minutes minimum, 30 par défaut).

Enregistrez, puis utilisez **Tester la connexion** pour vérifier les identifiants.

## Utilisation

L'appareil **EDF Energy account** apparaît dans l'onglet Découverte. Créez-le pour obtenir : tarif jour, tarif nuit (identique au tarif jour pour un tarif simple), abonnement (en livres) et dernière consommation du jour en kWh. Les tarifs sont en £ par kWh et en £ par jour.

## Scènes et tableaux de bord

- Déclencheurs : **Tarifs modifiés** (variables `tariff_code`, `day_rate`, `night_rate`, `standing_charge`) et **Nouvelle consommation du jour** (`date`, `kwh`).
- Action : **Actualiser les données EDF** lit le compte immédiatement et renvoie le code tarif, les prix et la dernière consommation.
- Widget **EDF Energy** : tarif, prix, consommation du jour et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-edf-energy-uk/issues).
