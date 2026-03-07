# 🤖 Aura Chatbot

Assistant IA conversationnel full-stack avec Spring Boot microservices, Angular et Docker.

---

## 🏗️ Architecture
```
┌─────────────────────────────────────────────────────┐
│              Eureka Server (port 8761)               │
│         Service Discovery — enregistrement           │
└──────┬───────────────┬───────────────┬──────────────┘
       │               │               │
┌──────▼──────┐ ┌──────▼──────┐ ┌─────▼──────┐
│ Auth Service│ │  Chatbot    │ │  Gateway   │
│  port 8081  │ │  port 9095  │ │  port 8080 │
└──────┬──────┘ └──────┬──────┘ └─────┬──────┘
       │               │               │
┌──────▼───────────────▼──────────────▼──────┐
│              PostgreSQL (port 5432)         │
└─────────────────────────────────────────────┘
                       │
              ┌────────▼────────┐
              │   Redis Cache   │
              │   port 6379     │
              └─────────────────┘
                       │
┌──────────────────────▼──────────────────────┐
│           Angular + Nginx (port 4200)        │
│              point d'entrée user             │
└─────────────────────────────────────────────┘
```

---

## ✨ Fonctionnalités

- 💬 **Chat IA** — conversation avec mémoire (20 messages)
- 📄 **RAG PDF** — upload et analyse de documents PDF
- 🖼️ **Analyse d'images** — vision IA via OpenRouter
- 🌐 **Web scraping** — recherche Google News en temps réel
- 🔐 **Auth complète** — JWT asymétrique RSA, Google OAuth, email verification
- 📱 **UI moderne** — sidebar avec historique, markdown
- 🗄️ **Persistance** — conversations et fichiers sauvegardés en base
- ⚡ **Cache Redis** — conversations et messages cachés en mémoire (TTL 1-2h)
- 🔀 **Nginx Reverse Proxy** — résolution CORS, point d'entrée unique

---

## 🚀 Lancement rapide

### Prérequis
- Docker Desktop installé
- Git

### Installation
```bash
# 1. Cloner le repo
git clone https://github.com/Arijhajjaji22/aura-chatbot.git
cd aura-chatbot

# 2. Configurer les variables d'environnement
cp .env.example .env
# Editez .env avec vos vraies clés API

# 3. Lancer tous les services
docker-compose up --build
```

### Accès

| Service | URL | Description |
|---------|-----|-------------|
| 🌐 Angular | http://localhost:4200 | Application web |
| 🔍 Eureka | http://localhost:8761 | Service Discovery |
| 🗄️ PGAdmin | http://localhost:5050 | Interface PostgreSQL |
| 🔌 Gateway | http://localhost:8080 | API Gateway |

---

## ⚙️ Configuration `.env`
```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=changeme
OPENROUTER_API_KEY=your-openrouter-key
MAIL_USERNAME=your-mail-username
MAIL_PASSWORD=your-mail-password
GOOGLE_CLIENT_ID=your-google-client-id
JWT_ACCESS_EXPIRATION=86400000
JWT_REFRESH_EXPIRATION=604800000
```

---

## 🛠️ Stack technique

| Technologie | Usage |
|-------------|-------|
| Spring Boot 3 | Microservices backend |
| Spring Cloud Gateway | API Gateway + JWT |
| Spring Security | Authentification |
| Spring AI | Intégration LLM |
| OpenRouter API | Modèles IA (Arcee Trinity, Llama, Mistral...) |
| PGVector | Embeddings RAG |
| Angular 10 | Frontend SPA |
| Nginx | Reverse Proxy + résolution CORS |
| Docker Compose | Orchestration |
| Eureka | Service Discovery |
| PostgreSQL 16 | Base de données |
| Redis | Cache conversations et messages (TTL 1-2h) |

---

## ⚡ Cache Redis

Redis est utilisé pour mettre en cache les données fréquemment consultées :

| Cache | Clé | TTL |
|-------|-----|-----|
| Messages | `messages::{conversationId}_{userId}` | 2h |
| Conversations | `conversations::{userId}` | 1h |

**Comportement :**
- 1ère requête → PostgreSQL → stocké dans Redis
- Requêtes suivantes → Redis directement (pas de DB)
- Écriture → cache invalidé automatiquement (`@CacheEvict`)

---

## 📁 Structure du projet
```
aura-chatbot/
├── docker-compose.yml          # Orchestration Docker
├── init-db.sh                  # Initialisation PostgreSQL
├── .env.example                # Template variables d'environnement
├── eureka-server/              # Service Discovery
├── gateway/                    # API Gateway + JWT Filter
├── springsecurityproject/      # Auth Service + Angular Frontend
│   └── angular-auth/           # Application Angular + Nginx
└── AI-with-spring/             # Chatbot Service + RAG + Redis Cache
```

---

## 🔄 CI/CD

GitHub Actions exécute automatiquement à chaque push :

- ✅ Build Eureka Server
- ✅ Build Auth Service
- ✅ Build Gateway
- ✅ Build Chatbot Service
- ✅ Build Angular

---

## 👤 Auteur

**Arij Hajjaji** — [GitHub](https://github.com/Arijhajjaji22)
