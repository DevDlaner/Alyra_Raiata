# RAIATA — Spécifications fonctionnelles

## 1. Contexte

La dématérialisation des logiciels et des jeux vidéo soulève la question de la propriété des licences numériques, de leur transférabilité et de leur revente.

RAIATA propose d'explorer une approche alternative reposant sur la blockchain, permettant de représenter des licences d'utilisation et des droits associés sous la forme de tokens ERC-1155.

Le projet constitue une preuve de concept réalisée dans le cadre de la certification RNCP39717, bloc 2.

## 2. Objectifs

- Commercialiser des actifs numériques transférables.
- Gérer plusieurs modèles d'émission de tokens.
- Maintenir un prix de référence en dollars indépendamment des fluctuations de l'ETH.
- Utiliser un oracle décentralisé pour calculer le montant des transactions.
- Permettre l'attribution de droits spécifiques selon les tokens possédés.
- Construire une architecture modulaire et réutilisable.

## 3. Catalogue initial

| Caractéristique       | Standard  | Collector | Founder        |
| --------------------- | --------- | --------- | -------------- |
| Identifiant           | 1         | 2         | 0              |
| Prix de référence     | 20 USD    | 50 USD    | Hors vente     |
| Émission maximale     | Illimitée | 100       | Illimitée      |
| Quantité initiale     | 0         | 0         | 3              |
| Mode d'émission       | À l'achat | À l'achat | Administration |
| Transférable          | Oui       | Oui       | Oui            |
| Licence d'utilisation | Oui       | Oui       | À définir      |
| Accès VIP             | Non       | Oui       | À définir      |
| Vote communautaire    | 1 voix    | 3 voix    | À définir      |
| Vote administratif    | Non       | Non       | 1 voix         |

Les fonctionnalités de vote et de contrôle d'accès constituent des extensions du socle fonctionnel initial.

## 4. Acteurs

### Visiteur

- Consulter le catalogue.
- Consulter les prix en USD et leur équivalent en ETH.
- Consulter les quantités disponibles.

### Utilisateur

- Connecter son portefeuille blockchain.
- Acheter un ou plusieurs actifs.
- Consulter les actifs possédés.
- Transférer ses actifs vers un autre portefeuille.

### Administrateur

- Créer de nouveaux types d'actifs.
- Définir les plafonds d'émission.
- Configurer les prix.
- Activer ou désactiver la commercialisation d'un produit.
- Retirer les recettes.
- Suspendre les ventes en cas de problème.

## 5. Règles métiers

- Chaque type d'actif possède un identifiant unique.
- Un actif peut avoir une émission limitée ou illimitée.
- Un plafond d'émission défini ne peut pas être dépassé.
- Les actifs commercialisés sont émis au moment de l'achat.
- Les tokens Founder sont émis selon la configuration initiale du projet.
- Leur émission ultérieure est réservée aux adresses habilitées.
- Ils ne sont pas commercialisés.
- Les prix sont exprimés en USD.
- Les paiements sont effectués en ETH sur le réseau Sepolia.
- Le montant du paiement est calculé à partir d'un oracle ETH/USD.
- Une donnée d'oracle invalide ou obsolète entraîne le refus de l'achat.
- Un achat et l'émission des tokens associés constituent une opération atomique.
- Seules les adresses autorisées peuvent effectuer des opérations administratives.

## 6. Évolutions envisagées

### Contrôle d'accès

Authentification par signature du portefeuille et vérification de la possession d'un token donnant accès à une ressource protégée.

### Gouvernance communautaire

Consultation des utilisateurs concernant les futures fonctionnalités du projet.

- Standard : une voix par token.
- Collector : trois voix par token.

### Gouvernance administrative

Certaines opérations administratives, telles que la modification des prix, nécessitent l'approbation d'au moins deux des trois droits Founder.

## 7. Périmètre exclu du MVP

- Marketplace secondaire dédiée.
- Paiement en stablecoins.
- Déploiement sur le réseau principal Ethereum.
- Gestion de comptes utilisateurs traditionnels.
- Application logicielle complète protégée par les licences.
- Gouvernance décentralisée complète.

## 8. Règles complémentaires et évolutions

### Éditions commerciales

L'édition Collector inclut l'intégralité des droits de l'édition Standard et y ajoute des privilèges spécifiques.

De nouvelles éditions peuvent être créées indépendamment des éditions existantes, avec leurs propres tarifs, plafonds d'émission et droits associés.

Le plafond d'émission d'un type de token est définitif après sa création.

Une évolution pourra permettre de définir une date limite de commercialisation pour certaines éditions. À l'issue de cette période, l'émission pourra être définitivement clôturée, renforçant ainsi la rareté des exemplaires déjà émis.

### Destruction des tokens

Les détenteurs peuvent volontairement détruire leurs tokens.

La destruction entraîne la perte des droits associés et ne permet pas de renouveler la capacité d'émission d'une édition limitée.

Cette fonctionnalité pourra être exploitée ultérieurement dans le cadre de mécanismes d'échange, de renouvellement ou de migration de licences entre différents produits.

### Évolution de la gouvernance administrative

Le nombre initial de tokens Founder et leurs destinataires sont configurables lors de l'initialisation de la plateforme. Pour la démonstration réalisée dans le cadre de la certification, trois exemplaires seront émis.

Ces tokens ne sont pas commercialisés et ne disposent pas d'un plafond définitif d'émission.

Les rôles de développeur, de déployeur, d'administrateur et de Founder sont indépendants. La solution doit permettre son déploiement pour le compte d'une entreprise tierce, avec attribution des permissions et des droits de gouvernance au client, sans imposer au prestataire technique de conserver des droits sur la plateforme.

Une future extension de gouvernance administrative pourra prendre en charge :

- La modification du nombre de droits de vote actifs.
- Le remplacement ou la révocation de droits en cas de perte d'un portefeuille.
- Le transfert des droits lors d'un changement de propriétaire de l'entreprise.
- L'intégration de nouveaux associés.
- La validation des décisions à la majorité absolue des droits de vote actifs.

Les droits associés aux tokens Founder sont propres à chaque projet. Un même utilisateur peut cumuler plusieurs rôles au sein d'un projet et disposer de droits différents au sein d'autres projets.

Les mécanismes de gouvernance seront indépendants du contrat ERC-1155 afin de préserver sa généricité.

Ces fonctionnalités avancées ne conditionnent pas la livraison du MVP.
