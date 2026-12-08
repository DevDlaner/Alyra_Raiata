# RAIATA — Spécifications fonctionnelles

## 1. Contexte

La dématérialisation des logiciels et des jeux vidéo soulève la question de la propriété des licences numériques, de leur transférabilité et de leur revente.

RAIATA propose d'explorer une approche alternative reposant sur la blockchain, permettant de représenter des licences d'utilisation et des droits associés sous la forme de tokens ERC-1155.

Le projet constitue une preuve de concept réalisée dans le cadre de la certification RNCP39717, bloc 2.

Au-delà de cette preuve de concept, RAIATA vise à constituer un socle technique générique et réutilisable, pouvant notamment être déployé pour le compte d'entreprises tierces.

## 2. Objectifs

- Commercialiser des actifs numériques transférables.
- Gérer plusieurs modèles d'émission de tokens.
- Maintenir un prix de référence en dollars américains indépendamment des fluctuations de l'ETH.
- Utiliser un oracle décentralisé pour calculer le montant des transactions.
- Garantir la validité technique des données utilisées pour les transactions.
- Permettre la configuration de protections contre les anomalies de prix.
- Attribuer des droits spécifiques selon les tokens possédés.
- Démontrer un mécanisme d'administration fondé sur la possession de tokens.
- Préparer une évolution vers une gouvernance collective.
- Construire une architecture modulaire, maintenable et réutilisable.

## 3. Catalogue initial

| Caractéristique       | Standard  | Collector | Founder        |
| --------------------- | --------- | --------- | -------------- |
| Identifiant           | 1         | 2         | 0              |
| Prix de référence     | 20 USD    | 50 USD    | Hors vente     |
| Émission maximale     | Illimitée | 100       | Illimitée      |
| Quantité initiale     | 0         | 0         | 3              |
| Mode d'émission       | À l'achat | À l'achat | Administration |
| Transférable          | Oui       | Oui       | Oui            |
| Destructible          | Oui       | Oui       | Oui            |
| Licence d'utilisation | Oui       | Oui       | À définir      |
| Accès VIP             | Non       | Oui       | À définir      |
| Vote communautaire    | 1 voix    | 3 voix    | À définir      |
| Vote administratif    | Non       | Non       | 1 voix         |
| Configuration oracle  | Non       | Non       | Oui            |

Les fonctionnalités de vote, de contrôle d'accès applicatif et d'accès VIP constituent des extensions du socle fonctionnel initial.

La configuration de l'oracle par les détenteurs de tokens Founder fait partie du MVP.

Les valeurs présentées dans ce catalogue correspondent à la configuration retenue pour la démonstration réalisée dans le cadre de la certification.

## 4. Acteurs

### 4.1. Visiteur

- Consulter le catalogue.
- Consulter les prix de référence en USD.
- Consulter leur équivalent en ETH.
- Consulter les quantités disponibles.
- Consulter le cours ETH/USD utilisé par la plateforme.

### 4.2. Utilisateur

- Connecter son portefeuille blockchain.
- Acheter un ou plusieurs actifs commercialisés.
- Consulter les actifs possédés.
- Transférer ses actifs vers un autre portefeuille.
- Détruire volontairement ses actifs.

### 4.3. Administrateur technique

Selon les permissions attribuées, l'administrateur technique peut :

- Créer de nouveaux types d'actifs.
- Définir les plafonds d'émission lors de leur création.
- Attribuer ou retirer les permissions d'émission.
- Émettre les tokens pour lesquels il dispose des permissions nécessaires.
- Initialiser la configuration commerciale du projet.

La gestion des ventes, leur suspension et le retrait des recettes relèvent des permissions définies dans le contrat de commercialisation.

La possession de droits d'administration technique ne confère pas automatiquement les droits associés aux tokens Founder.

### 4.4. Founder

Un Founder est un utilisateur possédant au moins un token ERC-1155 d'identifiant 0 au sein du projet concerné.

Dans le cadre du MVP, il peut :

- Accéder à un espace d'administration dédié.
- Consulter la configuration de l'oracle.
- Modifier les limites minimale et maximale du cours ETH/USD accepté.
- Activer ou désactiver le contrôle de ces limites.

Les droits Founder sont vérifiés directement par les smart contracts, indépendamment des restrictions appliquées par l'interface utilisateur.

Ils sont automatiquement acquis lors de la réception d'un token Founder et perdus lorsque l'utilisateur ne possède plus aucun token de ce type.

## 5. Gestion des actifs numériques

### 5.1. Création et émission

- Chaque type d'actif possède un identifiant unique au sein du contrat.
- Un actif peut avoir une émission limitée ou illimitée.
- Un plafond d'émission défini ne peut pas être dépassé.
- Le plafond d'émission est définitif après la création du type d'actif.
- Les permissions d'émission sont définies indépendamment pour chaque type d'actif.
- Les actifs commercialisés sont émis au moment de l'achat.
- Les tokens Founder sont émis selon la configuration initiale du projet.
- Leur émission ultérieure est réservée aux adresses habilitées.
- Les tokens Founder ne sont pas commercialisés.

### 5.2. Éditions commerciales

L'édition Collector inclut l'intégralité des droits de l'édition Standard et y ajoute des privilèges spécifiques.

De nouvelles éditions peuvent être créées indépendamment des éditions existantes, avec leurs propres tarifs, plafonds d'émission et droits associés.

Un projet utilisant RAIATA n'est pas tenu de proposer une édition Collector.

Une évolution pourra permettre de définir une date limite de commercialisation pour certaines éditions.

À l'issue de cette période, l'émission pourra être définitivement clôturée, renforçant ainsi la rareté des exemplaires déjà émis.

### 5.3. Transfert des actifs

Les tokens peuvent être transférés entre portefeuilles conformément au standard ERC-1155.

Les droits fondés sur la possession d'un token suivent automatiquement son transfert.

RAIATA ne fournit pas de marketplace secondaire dans le cadre du MVP.

### 5.4. Destruction des actifs

Les détenteurs peuvent volontairement détruire leurs tokens.

La destruction entraîne la perte des droits associés.

Pour les éditions limitées, le plafond d'émission s'applique au nombre total de tokens historiquement émis et non uniquement au nombre de tokens actuellement en circulation.

La destruction d'un token ne permet donc pas de renouveler la capacité d'émission d'une édition limitée.

Cette fonctionnalité pourra être exploitée ultérieurement dans le cadre de mécanismes d'échange, de renouvellement ou de migration de licences entre différents produits.

## 6. Commercialisation

### 6.1. Prix et paiements

- Les prix de référence sont exprimés en dollars américains (USD).
- Les prix commerciaux sont représentés en centimes de dollar dans les smart contracts.
- Les paiements sont effectués en ETH.
- Le réseau utilisé pour le MVP est Ethereum Sepolia.
- Le montant du paiement est calculé à partir du cours ETH/USD fourni par un oracle.
- Les prix commerciaux sont définis lors de la configuration de la boutique.
- Le MVP ne prévoit pas de modification des prix commerciaux par les Founders.

L'utilisation du dollar comme unité de référence n'implique pas l'utilisation d'un stablecoin.

### 6.2. Transactions

- Le montant nécessaire à l'achat est calculé à partir d'une donnée d'oracle valide.
- Une donnée invalide entraîne le refus de l'achat.
- Une quantité d'achat doit être strictement positive.
- Un achat ne peut pas entraîner le dépassement du plafond d'émission d'un actif.
- L'achat et l'émission des tokens associés constituent une opération atomique.
- Les opérations administratives sont soumises à des contrôles de permissions.

## 7. Oracle et sécurité des prix

### 7.1. Source de données

RAIATA utilise un flux de prix ETH/USD compatible avec l'interface AggregatorV3 de Chainlink.

L'adresse du flux est configurable lors du déploiement du contrat RaiataOracle.

Elle ne peut pas être modifiée après son déploiement.

L'oracle permet de dissocier le prix commercial d'un actif, exprimé en USD, du montant effectivement payé en ETH.

### 7.2. Validation obligatoire des données

Avant toute conversion, le contrat vérifie :

- Que le cours retourné est strictement positif.
- Que le timestamp de mise à jour est valide.
- Que le timestamp n'est pas situé dans le futur.
- Que la donnée n'a pas dépassé sa durée maximale de validité.
- Que la précision décimale du flux est supportée.

La durée maximale de validité est configurable lors du déploiement.

Elle doit être adaptée aux caractéristiques du flux utilisé.

Les précisions comprises entre 0 et 18 décimales sont supportées.

En cas d'indisponibilité du flux ou d'échec de validation, aucune valeur de secours n'est utilisée et la conversion est refusée.

Ces contrôles sont obligatoires et ne peuvent pas être désactivés.

### 7.3. Contrôle de cohérence économique

En complément des validations obligatoires, RAIATA propose un contrôle optionnel du cours à partir d'une fourchette de prix.

Configuration initiale retenue pour la démonstration :

| Paramètre             | Valeur     |
| --------------------- | ---------- |
| Cours minimum accepté | 100 USD    |
| Cours maximum accepté | 20 000 USD |
| Contrôle des limites  | Activé     |

Les limites sont exprimées en dollars entiers.

Lorsque le contrôle est activé, toute valeur située en dehors de cette fourchette entraîne le refus de la conversion.

Les valeurs exactement égales aux limites sont acceptées.

Le contrôle tient compte de la précision décimale du flux afin de ne pas accepter un dépassement fractionnaire des limites.

Cette protection vise à détecter certaines anomalies économiques manifestes et à protéger les utilisateurs comme le vendeur.

Elle ne constitue pas un mécanisme de détection de toutes les variations anormales du marché.

### 7.4. Administration des limites

Les limites minimale et maximale ainsi que l'activation du contrôle sont configurables lors du déploiement.

Elles peuvent ensuite être modifiées par tout détenteur d'au moins un token Founder.

Les règles suivantes s'appliquent :

- Le minimum doit être strictement positif.
- Le maximum doit être strictement supérieur au minimum.
- Une configuration valide est exigée même lorsque le contrôle est désactivé.
- Les limites et leur état d'activation sont modifiés dans une même transaction.
- Chaque configuration initiale ou modification est enregistrée par un événement blockchain.
- La désactivation du contrôle des limites ne désactive aucune autre validation.

Cette configuration évolutive évite qu'une variation durable du cours de l'ETH rende définitivement inutilisable une fourchette définie lors du déploiement.

Les Founders peuvent modifier les conditions d'acceptation du cours, mais ne peuvent pas modifier directement la valeur retournée par le flux Chainlink.

### 7.5. Précision des conversions

Les conversions monétaires sont réalisées exclusivement à partir de valeurs entières.

La conversion tient compte :

- Du prix commercial exprimé en centimes de dollar.
- Du cours brut retourné par l'oracle.
- De la précision décimale du flux.
- De la précision de l'ETH, exprimée en wei.

Le résultat est arrondi au wei supérieur afin de ne jamais produire un montant inférieur à la valeur exacte calculée.

Les calculs utilisent des opérations arithmétiques adaptées aux grandes valeurs, permettant notamment d'éviter les débordements intermédiaires lorsque le résultat final reste représentable.

Un résultat dépassant la capacité numérique supportée par Solidity entraîne le refus de la conversion.

### 7.6. Limites de la protection

Un cours incorrect mais compris dans la fourchette configurée peut être accepté.

Le contrôle ne permet pas non plus de détecter systématiquement une variation brutale entre deux valeurs situées à l'intérieur de cette fourchette.

La fiabilité des conversions reste dépendante de la qualité et de la disponibilité du flux externe.

Une future évolution pourra introduire une seconde source de données indépendante afin de vérifier la cohérence des cours avant d'autoriser une transaction.

Le recours à plusieurs oracles devra prendre en compte :

- Le coût supplémentaire en gas.
- Les différences de fréquence d'actualisation.
- Les divergences légitimes entre les sources.
- Le risque de réduction de la disponibilité du service.

## 8. Administration et gouvernance Founder

### 8.1. Configuration initiale

Le nombre initial de tokens Founder et leurs destinataires sont configurables lors de l'initialisation de la plateforme.

Pour la démonstration réalisée dans le cadre de la certification, trois exemplaires seront émis.

Ces tokens ne sont pas commercialisés et ne disposent pas d'un plafond définitif d'émission.

Les droits associés aux tokens Founder sont propres à chaque projet.

Un même utilisateur peut cumuler plusieurs rôles au sein d'un projet et disposer de droits différents au sein d'autres projets.

### 8.2. Administration individuelle

Dans le cadre du MVP, chaque Founder peut intervenir individuellement sur la configuration des limites de l'oracle.

Ce choix répond à plusieurs objectifs :

- Permettre une intervention rapide en cas de situation imprévue.
- Éviter qu'une anomalie ponctuelle ne nécessite systématiquement un processus de décision collective.
- Permettre l'utilisation de RAIATA par une entreprise disposant d'un unique responsable.
- Démontrer concrètement l'utilisation d'un token comme support de droits administratifs.
- Limiter la complexité du MVP.

Ce fonctionnement constitue un compromis de confiance assumé.

Un Founder peut notamment modifier les limites de manière à bloquer les ventes ou désactiver leur contrôle.

Les modifications restent publiques et traçables sur la blockchain.

La perte de tous les tokens Founder empêche toute nouvelle modification de la configuration, tant qu'aucun nouveau droit Founder n'est attribué par une adresse habilitée.

### 8.3. Espace Founder

Une interface dédiée permet aux détenteurs de tokens Founder d'accéder aux fonctionnalités d'administration disponibles.

Elle présente notamment :

- Le cours ETH/USD utilisé par la plateforme.
- La configuration actuelle des limites de prix.
- Les champs de modification des limites.
- L'état d'activation du contrôle.
- Une fonctionnalité de validation des modifications par transaction blockchain.

L'interface pourra également présenter des fonctionnalités futures sous la forme d'éléments visuels désactivés :

- Proposition de modification des prix commerciaux.
- Proposition de modification des règles de sécurité.
- Consultation des propositions de gouvernance.
- Participation aux votes administratifs.

Ces éléments seront explicitement identifiés comme des fonctionnalités non disponibles dans le MVP.

### 8.4. Gouvernance administrative collective

Une évolution pourra permettre de soumettre certaines décisions administratives à l'approbation collective des Founders.

Les opérations concernées pourront notamment comprendre :

- La modification des prix commerciaux.
- La modification des limites de prix de l'oracle.
- L'activation ou la désactivation de certaines protections.
- L'attribution ou la révocation de droits administratifs.
- La modification des règles de gouvernance.

La validation des décisions reposera sur la majorité absolue des droits de vote actifs.

Dans la configuration initiale de démonstration, une décision nécessiterait donc au minimum deux voix sur trois.

Le seuil de validation devra s'adapter à l'évolution du nombre de droits de vote actifs.

La gouvernance pourra également conserver certaines permissions individuelles d'urgence, distinctes des opérations nécessitant une décision collective.

Des mécanismes complémentaires devront empêcher l'utilisation multiple d'un même droit de vote, notamment lors du transfert d'un token pendant une consultation.

### 8.5. Évolution des droits administratifs

Une future extension de gouvernance administrative pourra prendre en charge :

- La modification du nombre de droits de vote actifs.
- Le remplacement ou la révocation de droits en cas de perte d'un portefeuille.
- Le transfert des droits lors d'un changement de propriétaire de l'entreprise.
- L'intégration de nouveaux associés.
- La délégation de certaines permissions individuelles.
- La définition des opérations nécessitant une approbation collective.

Les mécanismes de gouvernance seront indépendants du contrat ERC-1155 afin de préserver sa généricité.

L'introduction de nouvelles règles de gouvernance pourra nécessiter le déploiement ou le remplacement de contrats fonctionnels, sans imposer le remplacement des actifs ERC-1155 existants.

Ces fonctionnalités avancées ne conditionnent pas la livraison du MVP.

## 9. Architecture et réutilisabilité

### 9.1. Séparation des responsabilités

L'architecture repose sur trois contrats principaux :

| Contrat      | Responsabilité principale          |
| ------------ | ---------------------------------- |
| RaiataAssets | Gestion des actifs ERC-1155        |
| RaiataOracle | Validation et conversion monétaire |
| RaiataShop   | Commercialisation des actifs       |

Cette séparation permet d'isoler les responsabilités, de faciliter les tests et de limiter les dépendances entre les différentes fonctionnalités.

Le contrat ERC-1155 ne dépend pas de la logique commerciale, de l'oracle ou d'un système de gouvernance particulier.

### 9.2. Déploiement pour une entreprise tierce

Les rôles de développeur, de déployeur, d'administrateur technique et de Founder sont indépendants.

La solution doit permettre son déploiement pour le compte d'une entreprise tierce, avec attribution des permissions et des droits administratifs au client.

Le prestataire technique ne doit pas être contraint de conserver des droits sur la plateforme après sa livraison.

Chaque projet peut disposer de sa propre configuration :

- Catalogue commercial.
- Prix des actifs.
- Plafonds d'émission.
- Destinataires des tokens Founder.
- Paramètres de validation de l'oracle.
- Permissions techniques.

La solution doit rester adaptée aussi bien à un projet administré par une seule personne qu'à un projet impliquant plusieurs associés.

### 9.3. Maîtrise des dépendances

RAIATA privilégie l'utilisation de standards reconnus et de bibliothèques éprouvées, notamment OpenZeppelin.

L'intégration de Chainlink repose sur une interface Solidity compatible avec AggregatorV3.

L'installation du package complet Chainlink n'est pas nécessaire pour interroger un flux de prix existant.

Ce choix permet de limiter les dépendances transitives, de simplifier la maintenance et de réduire l'exposition aux vulnérabilités des packages inutilisés.

## 10. Stratégie de validation

Les smart contracts font l'objet de tests automatisés couvrant leurs comportements nominaux et leurs situations d'échec.

Une attention particulière est portée :

- Aux permissions d'administration et d'émission.
- Aux plafonds d'émission.
- Aux transferts et destructions de tokens.
- À la transmission et à la perte des droits Founder.
- Aux données d'oracle invalides ou obsolètes.
- Aux limites économiques et à leur configuration.
- Aux valeurs numériques extrêmes.
- Aux différentes précisions décimales.
- Aux arrondis et aux débordements arithmétiques.
- À l'indisponibilité des services externes.

Un contrat MockPriceFeed permet de simuler le fonctionnement d'un flux ETH/USD et de produire volontairement des données incorrectes.

Ce contrat est exclusivement destiné aux tests et aux démonstrations locales.

Les tests locaux sont complétés par une validation sur Ethereum Sepolia utilisant un véritable flux Chainlink.

La couverture de code constitue un indicateur de qualité des tests, mais ne constitue pas à elle seule une garantie d'absence de vulnérabilités.

## 11. Autres évolutions envisagées

### 11.1. Contrôle d'accès

Authentification par signature du portefeuille et vérification de la possession d'un token donnant accès à une ressource protégée.

Cette fonctionnalité permettra notamment de contrôler l'accès à un logiciel, à un jeu vidéo ou à un espace réservé aux détenteurs d'une édition Collector.

### 11.2. Gouvernance communautaire

Consultation des utilisateurs concernant les futures fonctionnalités du projet.

Les droits de vote envisagés sont :

- Standard : une voix par token.
- Collector : trois voix par token.

Cette gouvernance communautaire est distincte de la gouvernance administrative réservée aux Founders.

### 11.3. Évolution commerciale

- Modification des prix par décision collective.
- Clôture définitive de l'émission de certaines éditions.
- Échange et migration de licences.
- Intégration de nouvelles méthodes de paiement.
- Prise en charge éventuelle de stablecoins.

## 12. Périmètre exclu du MVP

- Marketplace secondaire dédiée.
- Paiement en stablecoins.
- Déploiement sur le réseau principal Ethereum.
- Gestion de comptes utilisateurs traditionnels.
- Application logicielle complète protégée par les licences.
- Contrôle d'accès VIP applicatif.
- Gouvernance communautaire fonctionnelle.
- Gouvernance administrative collective fonctionnelle.
- Modification des prix commerciaux par les Founders.
- Validation croisée de plusieurs oracles.
- Détection dynamique de la volatilité du marché.

Ces fonctionnalités constituent des perspectives d'évolution et ne sont pas nécessaires à la validation du socle fonctionnel initial.
