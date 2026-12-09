# Commercialisation de licences numériques sur blockchain

**Projet de certification RNCP39717 — Bloc 2**  
Renald GRANDJEAN — RAIATA

## Partie 1 — Présentation du projet

### 1. Objectif

L'objectif est de développer une boutique permettant de vendre des licences de logiciels ou de jeux vidéo sous forme de tokens ERC-1155.

Contrairement à une licence classique liée à un compte utilisateur, le token peut être conservé dans un portefeuille blockchain, transféré à un autre utilisateur ou détruit par son détenteur.

Le projet est une preuve de concept (MVP). Il vise également à constituer une base technique réutilisable pour d'autres produits ou entreprises. RAIATA est le nom de mon entreprise, dont les adresses web seront utilisées pour héberger la démonstration.

### 2. Fonctionnalités

La boutique propose deux éditions commerciales et un token d'administration :

|                   | Standard         | Collector                                      | Founder        |
| ----------------- | ---------------- | ---------------------------------------------- | -------------- |
| Identifiant       | 1                | 2                                              | 0              |
| Prix              | 20 USD           | 50 USD                                         | Hors vente     |
| Émission maximale | Illimitée        | 100                                            | Illimitée      |
| Utilisation       | Licence standard | Licence et avantages supplémentaires envisagés | Administration |

Le visiteur peut consulter le catalogue, les prix en USD et en ETH ainsi que la disponibilité des produits. Après connexion de son portefeuille, l'utilisateur peut acheter, consulter, transférer ou détruire ses tokens.

Le prix de référence reste fixe en dollars. Le montant en ETH est calculé à partir du cours ETH/USD fourni par Chainlink. Une tolérance de paiement limitée permet de tenir compte des variations du cours entre l'affichage du prix et l'exécution de la transaction.

### 3. Administration

Les droits d'administration fonctionnelle sont associés à la possession d'un token Founder. Chaque Founder peut individuellement :

- Modifier les limites de prix acceptées par l'oracle et activer ou désactiver ce contrôle.
- Suspendre ou reprendre les ventes, globalement ou par produit.
- Déclencher le retrait des recettes vers une adresse de trésorerie définie au déploiement.

Ces droits suivent les transferts du token. Ils ne permettent pas de modifier les prix commerciaux, le catalogue ou la destination des fonds. L'administration technique des actifs et des permissions d'émission est distincte.

### 4. Architecture

| Smart contract | Responsabilité                                                    |
| -------------- | ----------------------------------------------------------------- |
| `RaiataAssets` | Gestion des tokens ERC-1155, de leur émission et des permissions. |
| `RaiataOracle` | Validation du cours ETH/USD et conversion des prix en ETH.        |
| `RaiataShop`   | Catalogue, achats, gestion des ventes et retrait des recettes.    |

La séparation de ces responsabilités facilite les tests et permet de réutiliser les actifs existants avec de nouveaux contrats commerciaux. Le projet utilise Solidity, OpenZeppelin, Chainlink et Hardhat. Le déploiement de démonstration est prévu sur Ethereum Sepolia.

### 5. Validation et limites

À l'issue du développement des smart contracts, **146 tests automatisés sont validés, avec 100 % de couverture des lignes et des instructions** sur les trois contrats principaux et leurs deux mocks. La documentation NatSpec est également terminée.

Cette couverture ne garantit pas l'absence de vulnérabilités. Une protection contre la réentrance est intégrée ; sa validation dynamique spécifique reste à finaliser. Le déploiement Sepolia et la validation de l'interface restent à réaliser à ce stade.

Le MVP ne comprend ni marketplace secondaire, ni application protégée par les licences, ni gouvernance collective, ni paiement en stablecoins. Les avantages VIP et les droits de vote des éditions commerciales sont des évolutions envisagées, pas des fonctionnalités livrées.

La mise en production avec des fonds réels nécessitera une validation de sécurité complémentaire.

---

## Partie 2 — Annexe technique (lecture facultative)

Cette annexe détaille les règles des smart contracts et les choix d'architecture. La première partie suffit pour comprendre le périmètre et les objectifs du projet.

### A. Gestion des actifs — `RaiataAssets`

- Standard ERC-1155, suivi de l'offre en circulation et contrôle d'accès OpenZeppelin.
- Chaque type d'actif possède un identifiant unique, des métadonnées et un plafond d'émission fixé à sa création. Un plafond nul signifie une émission illimitée.
- Les permissions d'émission sont propres à chaque identifiant. La boutique doit recevoir les permissions nécessaires pour les produits commercialisés.
- Pour les éditions limitées, le plafond concerne le nombre de tokens historiquement émis. La destruction d'un token ne libère donc pas de capacité d'émission.
- Les transferts et destructions sont indépendants de l'état de la boutique. Les droits fondés sur la possession suivent le token.
- De nouveaux types d'actifs peuvent être créés par les adresses habilitées, sans modification automatique du catalogue commercial existant.

Les droits d'administration technique (création d'actifs, attribution et retrait des permissions d'émission) sont distincts des droits Founder. L'émission des tokens Founder est réservée aux adresses habilitées ; ils ne sont pas commercialisés par la boutique.

### B. Oracle — `RaiataOracle`

Le contrat interroge un flux ETH/USD via une interface locale compatible avec `AggregatorV3Interface` de Chainlink. L'adresse du flux et la durée maximale de validité sont fixées au déploiement. L'utilisation d'une interface locale évite d'importer l'intégralité du package Chainlink.

**Validations obligatoires :**

- Prix strictement positif.
- Timestamp de mise à jour non nul, non futur et suffisamment récent (la limite exacte de fraîcheur est acceptée).
- Précision comprise entre 0 et 18 décimales.
- Refus de la conversion si le flux est indisponible ou les données invalides, sans valeur de secours.

**Contrôle économique optionnel :** la fourchette initialement prévue est de 100 à 20 000 USD inclus, avec contrôle activé. Les Founders peuvent modifier les deux limites et l'état d'activation dans une même transaction. Le minimum doit être positif et le maximum strictement supérieur, même si le contrôle est désactivé. Les modifications sont enregistrées par événement. Désactiver cette fourchette ne désactive pas les validations obligatoires.

Le contrôle tient compte des décimales du flux. Il ne garantit pas que le prix reflète réellement le marché : une valeur incorrecte située à l'intérieur de la fourchette peut être acceptée. Une seconde source de données indépendante pourrait compléter ce mécanisme, au prix d'un coût en gas et de contraintes de disponibilité supplémentaires.

**Conversion :** les prix sont exprimés en centimes de dollar et les paiements en wei. Le calcul utilise uniquement des entiers ; le montant requis est arrondi au wei supérieur. Les opérations arithmétiques adaptées aux grandes valeurs évitent les débordements intermédiaires lorsque le résultat reste représentable. Un résultat hors capacité de `uint256` est refusé.

### C. Boutique — `RaiataShop`

**Configuration au déploiement**

Le catalogue doit être non vide. Chaque produit doit référencer un actif existant, posséder un prix positif et un identifiant unique, différent de celui du Founder. Les contrats d'actifs et d'oracle doivent exister et référencer le même contrat d'actifs. La trésorerie ne peut être ni l'adresse nulle ni la boutique elle-même.

Le catalogue, les prix, les références aux contrats, la trésorerie et la tolérance sont définitifs pour une instance de la boutique. Seule la disponibilité individuelle des produits est modifiable. L'ajout d'un produit ou un changement de prix implique une nouvelle boutique dans l'architecture actuelle.

**Achats**

La boutique doit être active, le produit activé et la quantité positive. Le prix total est recalculé pendant la transaction, à partir de données d'oracle valides. La multiplication du prix unitaire par la quantité est contrôlée. Les permissions d'émission et les plafonds sont vérifiés par le contrat d'actifs.

Le paiement et l'émission sont atomiques : un échec annule l'achat. Un événement `Purchase` indique l'acheteur, le produit, la quantité, le prix calculé et le montant payé.

**Tolérance de paiement**

Elle est fixée au déploiement, entre 0 et 500 points de base (0 à 5 %). L'écart maximal correspond au prix requis multiplié par la tolérance, divisé par 10 000, avec arrondi inférieur au wei. Les écarts positifs et négatifs sont acceptés dans cette limite, bornes incluses. Hors tolérance, l'achat est refusé. Si l'achat réussit, tout le paiement est conservé ; aucun trop-perçu n'est remboursé automatiquement.

**Suspension des ventes et retraits**

`Pausable` d'OpenZeppelin permet la suspension globale des achats, sans modifier l'état individuel des produits. Les estimations de prix (sous réserve de validité de l'oracle), la consultation du catalogue, les changements de disponibilité et les retraits restent possibles pendant une pause.

Un Founder peut retirer l'intégralité du solde ETH vers la treasury immuable. Il ne choisit ni un montant partiel ni une autre destination. Un solde nul ou un transfert échoué entraîne l'annulation du retrait. Le retrait est indépendant de l'oracle et un événement enregistre son initiateur, sa destination et son montant.

`ReentrancyGuard` d'OpenZeppelin est appliqué aux achats et aux retraits. Les configurations de produits, changements de disponibilité et pauses/reprises sont également tracés par événements.

### D. Droits Founder et configuration de démonstration

Toute adresse possédant au moins un token d'identifiant 0 bénéficie des mêmes permissions fonctionnelles, vérifiées directement par les contrats. Le déployeur ou un administrateur technique ne les obtient pas automatiquement. La perte ou la destruction du dernier token d'une adresse lui retire ses droits. En l'absence de tout Founder, les opérations réservées, y compris les retraits, restent indisponibles jusqu'à une nouvelle attribution autorisée.

L'administration individuelle constitue un compromis de confiance assumé : un seul Founder peut suspendre les ventes, modifier les limites économiques ou désactiver leur contrôle. Il ne peut pas rediriger les recettes.

| Paramètre                                                   | Configuration prévue                              |
| ----------------------------------------------------------- | ------------------------------------------------- |
| Réseau                                                      | Ethereum Sepolia                                  |
| Standard / Collector                                        | 20 USD / 50 USD                                   |
| Quantités commerciales initiales                            | 0 / 0                                             |
| Plafond Collector                                           | 100 exemplaires historiques                       |
| Founders initiaux                                           | 3 envisagés, à confirmer au déploiement           |
| Fourchette ETH/USD                                          | 100–20 000 USD, activée                           |
| Tolérance de paiement                                       | À confirmer au déploiement (maximum 5 %)          |
| Flux, fraîcheur maximale, treasury et destinataires Founder | À renseigner dans la configuration de déploiement |

La solution est conçue pour être déployée pour un tiers sans imposer au prestataire de conserver des droits administratifs. Chaque projet dispose de sa propre configuration.

### E. Validation et préparation du déploiement

| Domaine  | Points vérifiés par les tests locaux                                                                                    |
| -------- | ----------------------------------------------------------------------------------------------------------------------- |
| Actifs   | Permissions, plafonds, transferts, destructions et droits Founder.                                                      |
| Oracle   | Prix et timestamps invalides, indisponibilité, bornes, décimales, arrondis et valeurs extrêmes.                         |
| Boutique | Configuration, achats, tolérance, suspension, disponibilité, atomicité et retraits.                                     |
| Mocks    | `MockPriceFeed` pour les données et indisponibilités simulées ; `MockTreasury` pour les transferts acceptés ou refusés. |

Bilan de la phase smart contracts : 146 tests réussis, couverture des lignes et instructions de 100 % et NatSpec terminés. Les mocks sont réservés aux tests et démonstrations locales. Les tests dynamiques spécifiques à la réentrance ne font pas partie des 146 tests réussis.

Le déploiement Sepolia avec un véritable flux Chainlink et les tests de bout en bout avec le front-end restent prévus. L'interface devra notamment présenter les prix, stocks, états des ventes, tokens possédés et, pour les Founders, la configuration de l'oracle, les commandes d'administration, le solde de la boutique et la trésorerie.

Avant une mise en production : revue de sécurité des contrats et de leurs interactions, validation complémentaire de la réentrance, vérification des permissions, de la configuration, des dépendances externes et de la capacité de la treasury à recevoir les fonds. Les tests et la couverture ne remplacent pas un audit.

### F. Évolutions hors MVP

- Contrôle d'accès à un logiciel ou à des avantages VIP par signature du portefeuille et vérification des tokens possédés.
- Gouvernance communautaire : une voix par token Standard, trois par Collector.
- Gouvernance administrative distincte : une voix par Founder, majorité absolue des droits actifs (deux sur trois dans la configuration initialement envisagée). Prévoir le traitement des transferts pendant les votes, la délégation, la perte de portefeuilles et d'éventuelles permissions individuelles d'urgence.
- Évolution de la logique commerciale : modification des prix par décision collective, clôture définitive des émissions, échange ou migration de licences, nouvelles méthodes de paiement dont les stablecoins.
- Marketplace secondaire, validation croisée des oracles et contrôle dynamique de la volatilité.

Ces extensions nécessiteront de nouveaux composants ou le remplacement de contrats fonctionnels, sans nécessairement remplacer le contrat ERC-1155. Elles ne conditionnent pas la validation du MVP.
