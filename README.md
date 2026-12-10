# Commercialisation de licences numériques sur blockchain

Projet réalisé dans le cadre de la formation Alyra.  
Certification RNCP39717 — Bloc 2.

**Auteur :** Rénald GRANDJEAN

**Application :** [https://alyra.raiata.com](https://alyra.raiata.com)

## Présentation

Ce projet est une preuve de concept permettant de commercialiser des licences numériques sous la forme de tokens ERC-1155.

Les licences sont transférables et peuvent être émises en quantité limitée ou illimitée. Leur prix est exprimé en dollars américains, tandis que les paiements sont effectués en ETH grâce à un oracle Chainlink.

Les droits d'administration fonctionnelle sont associés à la possession de tokens Founder.

L'objectif est également de disposer d'un socle technique générique et réutilisable pour de futurs projets.

L'application est accessible publiquement depuis le 10 décembre 2026. Les transactions sont effectuées sur le réseau de test Ethereum Sepolia, sans utilisation d'ETH du réseau principal.

## Documentation

- [Spécifications fonctionnelles et techniques](./Specifications_projet_Alyra.md)

## Architecture

| Contrat      | Responsabilité                                                       |
| ------------ | -------------------------------------------------------------------- |
| RaiataAssets | Gestion des actifs ERC-1155 et des permissions d'émission            |
| RaiataOracle | Validation du cours ETH/USD et conversion monétaire                  |
| RaiataShop   | Commercialisation, administration des ventes et gestion des recettes |

Le front-end Next.js communique avec les smart contracts via Ethers.js. Les consultations sont effectuées via un fournisseur RPC et les transactions sont signées par l'utilisateur dans MetaMask. Aucune clé privée n'est stockée dans le front-end.

Les déploiements et la configuration initiale des contrats sont automatisés avec Hardhat Ignition, pour un environnement local Hardhat et pour le réseau Sepolia. Le réseau local utilise un oracle simulé, tandis que Sepolia utilise un flux de prix Chainlink.

## Actifs numériques

| Token ID | Actif     | Émission                    | Prix unitaire de référence |
| -------- | --------- | --------------------------- | -------------------------- |
| 0        | Founder   | 1 token émis au déploiement | Non commercialisé          |
| 1        | Standard  | Illimitée                   | 20 USD                     |
| 2        | Collector | 100                         | 50 USD                     |

Les métadonnées et les visuels des tokens sont préparés sur IPFS. Les URI IPFS sont configurées dans les contrats. Les fichiers sont actuellement épinglés sur un nœud local ; leur réplication sur un service de pinning distant reste à finaliser.

Pour garantir l'affichage des cartes dans cette première version, le front-end utilise des copies locales des visuels. La récupération dynamique des métadonnées IPFS reste à intégrer.

## Stack technique

- Solidity
- OpenZeppelin
- Chainlink
- Hardhat 3
- Hardhat Ignition
- Mocha et Chai
- Ethers.js
- TypeScript
- Next.js et CSS Modules
- MetaMask
- IPFS
- Ethereum Sepolia
- Git et GitHub
- Vercel

## Organisation du projet

| Dossier                | Contenu                                                                   |
| ---------------------- | ------------------------------------------------------------------------- |
| `blockchain/`          | Smart contracts, tests, scripts et configuration des déploiements         |
| `blockchain/ignition/` | Modules et paramètres de déploiement, historique du déploiement Sepolia   |
| `frontend/`            | Application web Next.js, interfaces utilisateur et intégration blockchain |

Les historiques des déploiements locaux temporaires sont exclus du versionnement Git. Les artefacts et le journal du déploiement Sepolia sont conservés dans le repository.

## Fonctionnalités

| Page      | Fonctionnalités                                                                                 | État au 10 décembre 2026                                                    |
| --------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Home      | Présentation du projet et des licences                                                          | Disponible                                                                  |
| Shop      | Catalogue, prix USD/ETH, achats simples et multiples                                            | Validé sur Sepolia                                                          |
| Inventory | Consultation des soldes, transfert et destruction des tokens                                    | Validé sur Sepolia                                                          |
| Founder   | Administration des ventes, pause de la boutique, paramètres de l'oracle et retrait des recettes | Parcours principal validé ; paramètres de l'oracle à vérifier intégralement |
| Voting    | Calcul indicatif du pouvoir de vote à partir des soldes réels                                   | Prévisualisation ; vote non implémenté                                      |
| Download  | Présentation des futurs téléchargements                                                         | Prévisualisation                                                            |

Le pouvoir de vote présenté dans l'interface est calculé à raison d'une voix par token Standard et de trois voix par token Collector. Aucun vote ni mécanisme de gouvernance n'est actuellement exécuté on-chain.

## Tests

Les smart contracts sont validés par des tests automatisés avec Mocha et Chai.

Résultats actuels :

- 146 tests réussis.
- 100 % de couverture des lignes.
- 100 % de couverture des instructions.

Exécution des tests depuis le dossier `blockchain` :

```bash
npx hardhat test
```

Mesure de la couverture :

```bash
npx hardhat test --coverage
```

### Validation fonctionnelle sur Sepolia

Les opérations suivantes ont été vérifiées manuellement depuis le front-end en environnement de développement :

- Connexion MetaMask et reconnaissance des droits Founder.
- Consultation du catalogue et conversion USD/ETH via l'oracle.
- Achat d'une licence Standard et achat multiple de licences Collector.
- Actualisation de l'inventaire et calcul du futur pouvoir de vote.
- Transfert et destruction de licences.
- Activation et désactivation des ventes par produit.
- Pause et reprise de la boutique.
- Retrait des recettes vers le portefeuille Treasury.

L'accès à l'espace Founder a également été validé depuis l'application publiée sur son domaine personnalisé. Une validation complète de l'ensemble des opérations depuis cette adresse reste à effectuer.

### Vérifications du front-end

- `npm audit` : aucune vulnérabilité signalée lors de la vérification des dépendances du front-end le 10 décembre 2026.
- ESLint : 0 erreur et 1 avertissement relatif aux dépendances d'un hook React.
- Build Next.js local et build Vercel réussis.

ESLint 9 est temporairement conservé pour assurer la compatibilité avec les plugins de la version actuelle de Next.js. Un override de la dépendance transitive `ws` d'Ethers.js a été appliqué pour corriger une vulnérabilité signalée par npm audit. Ces choix devront être réévalués lors des mises à jour des dépendances.

La couverture de code et l'absence de vulnérabilité signalée par npm audit ne constituent pas une garantie d'absence de vulnérabilités. Aucun audit de sécurité indépendant n'a encore été réalisé.

## Roadmap

### Jalon 1 — Jeudi 10 décembre 2026

Objectif : démonstration fonctionnelle du projet.

**État : objectif atteint.**

- [x] Architecture des smart contracts
- [x] Développement des smart contracts
- [x] Tests automatisés et couverture du code
- [x] Documentation NatSpec
- [x] Spécifications fonctionnelles et techniques
- [x] Modules de déploiement Hardhat Ignition
- [x] Déploiement et configuration des contrats en local et sur Sepolia
- [x] Préparation des visuels et des métadonnées IPFS
- [x] Connexion du portefeuille
- [x] Consultation du catalogue et des prix
- [x] Achat et consultation des actifs possédés
- [x] Transfert et destruction des licences
- [x] Interface d'administration Founder
- [x] Prévisualisation du futur pouvoir de vote
- [x] Première validation de bout en bout sur Sepolia
- [x] Build de production et première mise en ligne du front-end (anticipés)
- [x] Configuration du sous-domaine personnalisé (anticipée)

### Jalon 2 — Dimanche 13 décembre 2026

Objectif : finalisation du projet de certification.

- [x] Déploiement des contrats sur Sepolia
- [x] Mise en ligne du front-end sur Vercel
- [x] Configuration DNS et accès HTTPS sur `alyra.raiata.com`
- [x] Première validation du parcours utilisateur et du parcours Founder
- [ ] Finalisation des fonctionnalités du front-end retenues pour le POC
- [ ] Finalisation de la gestion des erreurs et des états de transaction
- [ ] Amélioration de l'interface et de l'expérience utilisateur
- [ ] Amélioration de la sélection des comptes MetaMask
- [ ] Amélioration de l'affichage des prix et des liens vers les transactions
- [ ] Adaptation et validation sur les écrans desktop, tablette et mobile
- [ ] Correction de l'avertissement ESLint relatif au hook React
- [ ] Réplication distante des visuels et métadonnées IPFS
- [ ] Récupération dynamique des métadonnées IPFS dans le front-end
- [ ] Validation complète du parcours utilisateur depuis l'application hébergée
- [ ] Validation complète du parcours Founder, notamment des paramètres de l'oracle
- [ ] Vérification de la procédure de déploiement local pour la soutenance
- [ ] Finalisation du README et de la documentation
- [ ] Préparation des éléments attendus pour la certification

Le déploiement Sepolia réalisé le 10 décembre constitue le déploiement actuel de référence. Un nouveau déploiement ne sera nécessaire qu'en cas de modification des smart contracts ou de leur configuration initiale le nécessitant.

### TODO supplémentaire pour dimanche

- [ ] Bandeau Chainlink avec actualisation toutes les 30 secondes.
- [ ] Compte à rebours avant la prochaine lecture.
- [ ] Formatage des prix USD et ETH.
- [ ] Présentation de la Founder dans le Shop.
- [ ] Nombre de licences existantes par catégorie.
- [ ] Barre de répartition des Collector.
- [ ] Actualisation des statistiques après chaque transaction.

### Bonus — Avant la soutenance

- [ ] Application Unity de démonstration
- [ ] Authentification par portefeuille blockchain
- [ ] Vérification des droits associés aux licences ERC-1155
- [ ] Démonstration du gain et de la perte des droits d'utilisation

### Évolutions futures — Hors périmètre du POC

- [ ] Implémentation d'un système de vote et de gouvernance

### Hors certification — Avant une mise en production commerciale

- [ ] Tests de sécurité complémentaires, notamment de réentrance
- [ ] Analyse statique et tests avancés
- [ ] Audit de sécurité indépendant
- [ ] Réévaluation des dépendances et des choix de compatibilité temporaires
- [ ] Validation des conditions de déploiement sur le réseau principal

## Déploiement

Réseau cible : **Ethereum Sepolia — Chain ID 11155111**.

Date de déploiement : 10 décembre 2026.

| Contrat      | Adresse                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| RaiataAssets | [`0xd50DeB26A5BE4aA164Eb5F304e533D9643b18886`](https://sepolia.etherscan.io/address/0xd50DeB26A5BE4aA164Eb5F304e533D9643b18886) |
| RaiataOracle | [`0x1bec40a6c0b20f8572147F762Dbdef57FEaEDD04`](https://sepolia.etherscan.io/address/0x1bec40a6c0b20f8572147F762Dbdef57FEaEDD04) |
| RaiataShop   | [`0xe2aEbD6dC07D14512ABf24a1b201Cc3795a58e1A`](https://sepolia.etherscan.io/address/0xe2aEbD6dC07D14512ABf24a1b201Cc3795a58e1A) |

Application : [https://alyra.raiata.com](https://alyra.raiata.com)

Adresse alternative Vercel : [https://alyra-raiata.vercel.app](https://alyra-raiata.vercel.app)

Le front-end est hébergé sur Vercel et déployé depuis le repository GitHub, avec `frontend/` comme répertoire racine du projet Vercel. Le sous-domaine personnalisé est configuré chez OVHcloud.

Un environnement Hardhat local (Chain ID 31337) est également disponible pour le développement et les démonstrations. Il nécessite un nœud et un déploiement locaux actifs, ainsi qu'une configuration des adresses correspondantes. Il ne constitue pas un réseau public accessible aux visiteurs du site.

## Licence

MIT
