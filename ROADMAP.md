# RAIATA Studio — Roadmap

**Version de référence :** 1.0 — 13 décembre 2026  
[Retour au README](./README.md)

Ce document conserve la traçabilité du développement de la première version du système de licences RAIATA et distingue les travaux réalisés, les améliorations reportées et les perspectives d'évolution. Il sert également de support au retour d'expérience du projet.

## 1. Réalisations de la version 1.0

### Architecture et smart contracts

- [x] Définition des spécifications fonctionnelles et techniques.
- [x] Séparation des responsabilités entre RaiataAssets, RaiataOracle et RaiataShop.
- [x] Gestion des licences ERC-1155, des permissions d'émission et des plafonds historiques.
- [x] Gestion des éditions Founder, Standard et Collector.
- [x] Conversion USD/ETH et validation des données de l'oracle.
- [x] Gestion du catalogue, des achats et des recettes.
- [x] Administration fonctionnelle fondée sur la possession de tokens Founder.
- [x] Mécanismes de contrôle des accès, de suspension des ventes et de protection contre la réentrance.
- [x] Documentation NatSpec, puis simplification pour faciliter la lecture et la maintenance.

### Tests, qualité et déploiement blockchain

- [x] Suite de 146 tests automatisés et couverture de 100 % des lignes et des instructions lors de la validation de référence.
- [x] Tests de l'oracle avec MockPriceFeed.
- [x] Modules et paramètres Hardhat Ignition pour les environnements local et Sepolia.
- [x] Déploiement et configuration des contrats sur Sepolia le 10 décembre 2026.
- [x] Conservation des artefacts et du journal du déploiement Sepolia dans Git.
- [x] Exclusion des historiques de déploiement locaux temporaires du versionnement.
- [x] Compilation et nouvelle mesure de couverture après simplification des NatSpec, le 13 décembre 2026.

### Application web et parcours utilisateur

- [x] Interface Next.js et TypeScript, charte graphique et CSS Modules.
- [x] Connexion MetaMask et choix du réseau.
- [x] Consultation du catalogue, achat simple et achat multiple de licences.
- [x] Inventaire, consultation des soldes, transfert et destruction des licences.
- [x] Interface Founder : gestion des ventes, pause et reprise, configuration de l'oracle et retrait des recettes.
- [x] Validation manuelle du parcours acheteur et du parcours administratif principal sur Sepolia.
- [x] Refonte de l'accueil autour du concept de plateforme de licences.
- [x] Présentation des futurs espaces de gestion de projets et de marché secondaire.
- [x] Prévisualisation du pouvoir de vote (1 voix par Standard, 3 par Collector), puis désactivation du lien de navigation Voting pour la version 1.0.
- [x] Préparation de l'espace Download.
- [x] Formatage des prix USD et ETH, conservation de la précision intégrale des paiements.
- [x] Affichage du cours ETH/USD validé, de son horodatage et de sa validité.
- [x] Actualisation automatique des données toutes les 30 secondes et compte à rebours avant la prochaine lecture.
- [x] Affichage des statistiques Standard, Collector et Founder, avec répartition graphique du stock Collector.
- [x] Actualisation des statistiques après achat et conservation du lien de transaction Etherscan.
- [x] Premiers ajustements de l'interface pour les petits écrans.

### Métadonnées et visuels

- [x] Création des visuels et des métadonnées des éditions.
- [x] Importation et épinglage des ressources dans IPFS Desktop.
- [x] Configuration des URI IPFS dans le contrat ERC-1155.
- [x] Intégration de copies embarquées des visuels dans le front-end.

### Publication et qualité du front-end

- [x] Correction des vulnérabilités npm signalées le 10 décembre, puis audit sans vulnérabilité signalée.
- [x] Premier build et déploiement Vercel le 10 décembre 2026.
- [x] Configuration DNS et HTTPS sur `alyra.raiata.com`.
- [x] Validation de la connexion Founder depuis le domaine personnalisé.
- [x] Correction du warning React lié à la mémorisation des soldes.
- [x] Build local et lint sans erreur ni avertissement le 13 décembre 2026.

## 2. Travaux envisagés mais reportés

Ces améliorations n'étaient pas indispensables au périmètre de la version 1.0. Elles restent à réaliser ou à valider avant d'être considérées comme terminées.

### Interface et validation fonctionnelle

- [ ] Améliorer la sélection des comptes MetaMask et la gestion des permissions du portefeuille.
- [ ] Compléter la gestion des erreurs et des états de transaction.
- [ ] Approfondir les tests et l'adaptation aux écrans desktop, tablette et mobile.
- [ ] Ajouter un second projet à l'accueil, clairement identifié comme futur projet.
- [ ] Effectuer une validation complète des parcours depuis la version 1.0 publiée.
- [ ] Valider intégralement la modification des paramètres de l'oracle depuis l'interface Founder.
- [ ] Vérifier la procédure complète de redéploiement local.

### IPFS et interopérabilité

- [ ] Répliquer les ressources sur un nœud IPFS distant en conservant les CID existants.
- [ ] Intégrer la récupération dynamique des métadonnées et des visuels IPFS dans le front-end.
- [ ] Vérifier l'importation et l'affichage des ERC-1155 dans MetaMask et d'autres clients compatibles.

**Retour d'expérience IPFS :** l'importation directe des CID et des archives CAR chez Pinata était réservée aux offres payantes lors des essais. Les imports de dossiers classiques ont produit un CID différent, mais reproductible. La réplication distante a donc été reportée afin de conserver les URI des contrats déjà déployés et de ne pas introduire de coûts supplémentaires.

### Intégration dans une application Unity

- [ ] Développer une application de référence permettant de vérifier les droits d'utilisation associés aux licences.
- [ ] Mettre en place l'authentification par portefeuille avec preuve de possession.
- [ ] Vérifier les droits Standard et Collector depuis l'application.
- [ ] Montrer la prise en compte de l'acquisition, du transfert et de la perte des droits d'utilisation.
- [ ] Rendre l'application téléchargeable depuis l'espace Download.

### Maintenance et documentation

- [ ] Compléter la revue du principe Checks-Effects-Interactions (CEI), des événements et des risques de sécurité.
- [ ] Envisager des interfaces Solidity documentées pour séparer les NatSpec publiques des implémentations.
- [ ] Maintenir les spécifications en cohérence avec les versions successives.

### Finalisation de la livraison 1.0

- [ ] Vérifier les fichiers et l'historique Git avant l'ouverture du dépôt au public.
- [ ] Publier la version 1.0 du front-end sur Vercel et vérifier le déploiement.
- [ ] Finaliser le carnet et les éléments attendus pour la certification Alyra.

## 3. Évolutions naturelles du système

### Distribution des licences RAIATA Studio

- [ ] Utiliser le système pour distribuer les licences des futurs jeux et logiciels RAIATA Studio.
- [ ] Développer une architecture multiprojet et une présentation unifiée des catalogues.
- [ ] Faciliter la création et la configuration de nouveaux projets, éditions et contrats.
- [ ] Développer des composants réutilisables pour intégrer la vérification des licences dans les applications clientes.
- [ ] Définir les conditions d'utilisation des licences et les droits associés à chaque édition.

### Ouverture à d'autres créateurs

- [ ] Étudier les solutions existantes et les besoins des développeurs indépendants.
- [ ] Proposer un espace de création et de gestion de projets tiers.
- [ ] Permettre à chaque créateur de gérer ses éditions, ses prix et ses droits d'administration.
- [ ] Développer un marché secondaire permettant l'achat et la revente de licences éligibles entre utilisateurs.
- [ ] Définir les règles de revente et les éventuels frais de plateforme.

### Gouvernance et fonctionnalités communautaires

- [ ] Implémenter un système de vote communautaire fondé sur les droits associés aux licences.
- [ ] Définir les modalités de gouvernance entre plusieurs détenteurs Founder.
- [ ] Étudier la gestion du cycle de vie des droits Founder (cession, révocation, remplacement, nouveaux associés).

Ces mécanismes constituent des pistes d'évolution. La version actuelle ne propose ni vote on-chain, ni gouvernance collective opérationnelle.

### Prérequis à une exploitation commerciale réelle

- [ ] Compléter les tests de sécurité, notamment la validation dédiée des protections contre la réentrance.
- [ ] Intégrer une analyse statique et des tests de sécurité avancés.
- [ ] Faire réaliser un audit de sécurité indépendant.
- [ ] Renforcer l'automatisation des tests et des livraisons.
- [ ] Réévaluer les dépendances, les overrides et les choix de compatibilité temporaires.
- [ ] Mettre en place une solution pérenne de disponibilité des métadonnées IPFS et des accès RPC.
- [ ] Définir les procédures de surveillance et de gestion des incidents.
- [ ] Valider les conditions juridiques, réglementaires et techniques d'une commercialisation réelle.
- [ ] Sélectionner le réseau de production et valider sa configuration, notamment le flux de prix et ses paramètres.

## Retour d'expérience — Version 1.0

La séparation des contrats, les tests automatisés et l'automatisation des déploiements ont permis de disposer rapidement d'un socle opérationnel, puis d'améliorer l'interface sans redéployer les contrats Sepolia. La simplification de la documentation NatSpec a amélioré la lisibilité du code sans modification de la logique métier.

Les principales limites identifiées concernent la réplication distante IPFS, la gestion des comptes du portefeuille, la validation exhaustive de l'interface et l'absence d'audit indépendant. Les fonctionnalités de distribution dans des logiciels tiers, de gouvernance et de marché secondaire constituent les prochaines étapes du produit, et non des fonctions déjà disponibles.
