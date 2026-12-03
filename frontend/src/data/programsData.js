export const programs = [
  {
    id: 'agentic-ai',
    title: 'AI Generalist',
    shortName: 'AI Generalist',
    tagline: 'Complete 13-Module, 6-Phase Engineering Curriculum: From Foundations to Autonomous Swarms.',
    category: 'Artificial Intelligence',
    badge: 'Open for Admission',
    isLocked: false,
    duration: '12 Weeks',
    level: 'Advanced',
    rating: 4.98,
    reviewsCount: 1240,
    studentsCount: '3,800+ Enrolled',
    icon: 'Bot',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    overview: 'The definitive 13-module, 6-phase engineering curriculum for building autonomous intelligent systems. Master technical foundations, agent architectures, tool calling, persistent memory, retrieval-augmented generation (RAG), autonomous planning, multi-agent collaboration, LangGraph, Model Context Protocol (MCP), computer use, and production evaluation.',
    topics: [
      'Module 01: Introduction to Artificial Intelligence (Evolution from 1863 to Agentic AI)',
      'Module 02: Programming and LLM Foundations (APIs, JSON, Structured Prompting)',
      'Module 03: Prompt Engineering & Structured Prompting (CoT, JSON Schemas, Injection Defense)',
      'Module 04: Retrieval-Augmented Generation (Documents, Chunking, Embeddings, Vector DBs)',
      'Module 05: LangChain Framework & Full-Stack RAG Apps (LCEL, Chroma, FastAPI, LangGraph)',
      'Module 06: Memory and Context Engineering (Short/Long-term, Graphs, Persistence)',
      'Module 07: Retrieval-Augmented Generation (Chunking, Vector DBs, Hybrid Search)',
      'Module 08: Planning, Reasoning and Autonomous Execution (ReAct, Reflection)',
      'Module 09: Multi-Agent Systems (Supervisor-Worker, Delegation, Shared State)',
      'Module 10: Agent Development Frameworks (LangChain & LangGraph Workflows)',
      'Module 11: Agent Interoperability and Computer Use (MCP, Browser Automation, A2A)',
      'Module 12: Production, Deployment and Agent Evaluation (FastAPI, Docker, Security)',
      'Module 13: Beyond Agentic AI (World Models, Embodied AI, Neuro-symbolic Systems)'
    ],
    phases: [
      {
        phaseNumber: 1,
        title: 'Phase 1: Foundations of AI',
        weeks: 'Weeks 1–2',
        modules: [
          {
            moduleNumber: 'Module 01',
            title: 'Introduction to Artificial Intelligence',
            objective: 'Understand the evolution of AI and where Agentic AI fits.',
            topics: [
              'What is Artificial Intelligence?',
              'Evolution of AI: Traditional AI to Generative AI',
              'Machine Learning and Deep Learning',
              'NLP and Computer Vision',
              'Generative AI and LLMs',
              'What is an AI agent?',
              'Agentic AI vs Generative AI',
              'Real-world applications of Agentic AI'
            ],
            practical: 'Compare a chatbot, a traditional automation system and an AI agent.',
            status: 'active',
            dayNumber: 1,
            url: '/agentic-ai/day-1/part1.html'
          },
          {
            moduleNumber: 'Module 02',
            title: 'Programming and LLM Foundations',
            objective: 'Understand the technical building blocks.',
            topics: [
              'Python fundamentals and data structures',
              'Functions, modules and exception handling',
              'APIs and HTTP requests',
              'JSON and structured data',
              'Introduction to LLM architecture',
              'Tokens, context windows and embeddings',
              'Temperature and model parameters',
              'Introduction to Gemini and OpenRouter APIs',
              'NLP & Transformer architectures (ChatGPT internals), Gemini & OpenRouter APIs'
            ],
            practical: 'Build an LLM-powered Python application.',
            status: 'active',
            dayNumber: 2,
            url: '/agentic-ai/day-2/part1.html'
          },
          {
            moduleNumber: 'Module 03',
            title: 'Prompt Engineering and Structured Prompting',
            objective: 'Design reliable, structured, and injection-safe prompts for production LLM workflows.',
            topics: [
              'Anatomy of a prompt (Role, Task, Context, Constraints, Format)',
              'Zero-shot, one-shot, and few-shot prompting',
              'System, User, and Assistant message hierarchy',
              'Chain-of-Thought (CoT), Self-Consistency, ToT & ReAct',
              'Delimiters, negative constraints & strict JSON schemas',
              'Hallucination control, grounding & prompt injection defense',
              'RTF, CRISPE, and CO-STAR frameworks & A/B evaluation',
              'Complete directory of AI tools (LLMs, coding, image, video, voice)',
              'Master Pro Prompt Library with architect dissections for every tool',
              'Building Python API projects using Prompt Templates with Gemini & OpenRouter API keys'
            ],
            practical: 'Build a Python prompt builder, JSON validator, and A/B evaluator.',
            status: 'active',
            dayNumber: 3,
            url: '/agentic-ai/day-3/part1.html'
          }
        ]
      },
      {
        phaseNumber: 2,
        title: 'Phase 2: Core Agent Engineering',
        weeks: 'Weeks 3–4',
        modules: [
          {
            moduleNumber: 'Module 04',
            title: 'Retrieval-Augmented Generation (RAG)',
            objective: 'Master document ingestion, overlapping chunks, embeddings, vector databases, two-stage RAG, and Hybrid/Agentic RAG.',
            topics: [
              'Why traditional LLMs need RAG vs fine-tuning',
              'Loading documents (PDF, Word, web, SQL, APIs)',
              'Text splitting, chunk size and chunk overlap',
              'Text embeddings and semantic vectors',
              'Cosine similarity math and top-K retrieval',
              'Vector databases (Chroma, FAISS, Pinecone, Weaviate)',
              'Metadata filtering and grounded prompting',
              'Two-stage RAG: indexing and runtime querying',
              'Hallucination prevention safeguards',
              'Naive, Hybrid (BM25 + Vector), Conversational and Agentic RAG'
            ],
            practical: 'Run chunking, cosine similarity, and top-K retrieval labs in Python.',
            status: 'active',
            dayNumber: 4,
            url: '/agentic-ai/day-4/part1.html'
          },
          {
            moduleNumber: 'Module 05',
            title: 'LangChain Framework & RAG Engineering',
            objective: 'Build real RAG apps connecting PDF loaders, Chroma, LCEL pipes, FastAPI + React, and LangGraph.',
            topics: [
              'What LangChain is and why developers use it',
              '8 core building blocks and LCEL pipe chains (|)',
              'Document loaders (PyPDFLoader) and RecursiveCharacterTextSplitter',
              'Vector store indexing and retriever setup with Chroma',
              'RunnablePassthrough and StrOutputParser in college PDF RAG',
              'Full-stack RAG deployment (React + FastAPI + LangChain + Chroma)',
              'Library analogy and LangChain vs LangGraph stateful workflows',
              '10 real-world RAG project architectures',
              'Offline runnable Python RAG pipeline (offline_rag_chain.py)'
            ],
            practical: 'Build an end-to-end College PDF RAG Assistant with LangChain LCEL and Chroma.',
            status: 'active',
            dayNumber: 5,
            url: '/agentic-ai/day-5/part1.html'
          }
        ]
      },
      {
        phaseNumber: 3,
        title: 'Phase 3: Memory, Knowledge and RAG',
        weeks: 'Weeks 5–6',
        modules: [
          {
            moduleNumber: 'Module 06',
            title: 'Memory and Context Engineering',
            objective: 'Make agents retain and use relevant information.',
            topics: [
              'Short-term memory',
              'Long-term memory',
              'Episodic and semantic memory',
              'Conversation history',
              'Context windows',
              'Memory storage and retrieval',
              'Memory summarization',
              'Knowledge graphs',
              'Memory management strategies'
            ],
            practical: 'Build a personal AI assistant with persistent memory.',
            status: 'active',
            dayNumber: 6,
            url: '/agentic-ai/day-6/part1.html'
          },
          {
            moduleNumber: 'Module 07',
            title: 'Retrieval-Augmented Generation (RAG)',
            objective: 'Give agents access to external knowledge.',
            topics: [
              'Introduction to RAG',
              'Why LLMs need external knowledge',
              'Document ingestion',
              'Text splitting and chunking',
              'Embeddings',
              'Vector databases',
              'Similarity search',
              'Retrieval strategies',
              'RAG architecture',
              'RAG evaluation',
              'Introduction to Agentic RAG'
            ],
            practical: 'Build a college document question-answering system using RAG.',
            status: 'active',
            dayNumber: 7,
            url: '/agentic-ai/day-7/part1.html'
          }
        ]
      },
      {
        phaseNumber: 4,
        title: 'Phase 4: Advanced Agentic AI',
        weeks: 'Weeks 7–8',
        modules: [
          {
            moduleNumber: 'Module 08',
            title: 'Planning, Reasoning and Autonomous Execution',
            objective: 'Teach agents to solve multi-step problems.',
            topics: [
              'Goal-oriented agents',
              'Task decomposition',
              'Planning strategies',
              'ReAct architecture',
              'Reflection and self-evaluation',
              'Planning and execution loops',
              'Error recovery',
              'Retry mechanisms',
              'Human-in-the-loop',
              'Guardrails and autonomy levels'
            ],
            practical: 'Build an autonomous research assistant that plans, searches, analyzes and generates a report.',
            status: 'active',
            dayNumber: 8,
            url: '/agentic-ai/day-8/part1.html'
          },
          {
            moduleNumber: 'Module 09',
            title: 'Multi-Agent Systems',
            objective: 'Build systems where multiple agents collaborate.',
            topics: [
              'Single agent vs multi-agent',
              'Multi-agent architecture',
              'Supervisor and worker agents',
              'Specialized agents',
              'Agent delegation',
              'Agent communication',
              'Shared state and context',
              'Sequential and parallel execution',
              'Agent coordination',
              'Failure handling in multi-agent systems'
            ],
            practical: 'Build a multi-agent research and report-generation system.',
            status: 'active',
            dayNumber: 9,
            url: '/agentic-ai/day-9/part1.html'
          }
        ]
      },
      {
        phaseNumber: 5,
        title: 'Phase 5: Frameworks and Emerging Technologies',
        weeks: 'Weeks 9–10',
        modules: [
          {
            moduleNumber: 'Module 10',
            title: 'Agent Development Frameworks',
            objective: 'Understand how to implement production-oriented agent workflows.',
            topics: [
              'Introduction to LangChain',
              'LangChain components',
              'Tools and toolkits',
              'Structured outputs',
              'Introduction to LangGraph',
              'Graph-based workflows',
              'Nodes, edges and state',
              'Conditional routing',
              'Checkpointing',
              'Stateful agent workflows'
            ],
            practical: 'Build a stateful customer-support agent using LangGraph.',
            status: 'active',
            dayNumber: 10,
            url: '/agentic-ai/day-10/part1.html'
          },
          {
            moduleNumber: 'Module 11',
            title: 'Agent Interoperability and Computer Use',
            objective: 'Connect agents to other systems and applications.',
            topics: [
              'Model Context Protocol (MCP)',
              'MCP clients and servers',
              'Resources, tools and prompts',
              'Agent-to-Agent (A2A) communication',
              'Computer-use agents',
              'Browser automation',
              'Desktop interaction',
              'Multimodal agents',
              'Vision-enabled agents',
              'Secure execution and approvals'
            ],
            practical: 'Build a browser-based research agent and connect it to an MCP tool server.',
            status: 'active',
            dayNumber: 11,
            url: '/agentic-ai/day-11/part1.html'
          }
        ]
      },
      {
        phaseNumber: 6,
        title: 'Phase 6: Production and Future AI',
        weeks: 'Weeks 11–12',
        modules: [
          {
            moduleNumber: 'Module 12',
            title: 'Production, Deployment and Agent Evaluation',
            objective: 'Turn experimental agents into reliable applications.',
            topics: [
              'Agent testing strategies',
              'Evaluation metrics',
              'Tracing and observability',
              'Hallucination handling',
              'Prompt injection and tool security',
              'Access control',
              'API and database security',
              'Cost and latency optimization',
              'FastAPI integration',
              'Docker fundamentals',
              'Cloud deployment',
              'Monitoring and maintenance'
            ],
            practical: 'Deploy a production-style agent application.',
            status: 'active',
            dayNumber: 12,
            url: '/agentic-ai/day-12/part1.html'
          },
          {
            moduleNumber: 'Module 13',
            title: 'Beyond Agentic AI',
            objective: 'Explore emerging AI technologies.',
            topics: [
              'Small Language Models',
              'Multimodal AI',
              'Computer-use intelligence',
              'Autonomous software engineering',
              'Agent ecosystems',
              'AI memory and knowledge graphs',
              'World models',
              'Embodied AI',
              'Physical AI and robotics',
              'Vision-Language-Action models',
              'Neuro-symbolic AI',
              'AI safety and responsible development'
            ],
            practical: 'Design a future-oriented intelligent system architecture.',
            status: 'active',
            dayNumber: 13,
            url: '/agentic-ai/day-13/part1.html'
          }
        ]
      }
    ],
    techStack: ['Python', 'FastAPI', 'LangGraph', 'LangChain', 'ChromaDB', 'Docker', 'MCP Protocol', 'OpenRouter', 'Google Gemini'],
    careerRoles: ['Agentic Systems Architect', 'Autonomous AI Engineer', 'AI Automation Specialist', 'Applied AI Researcher'],
    projects: [
      'Compare a chatbot, a traditional automation system and an AI agent',
      'Build an LLM-powered Python application with structured outputs',
      'Design and implement a basic AI agent with perception-action loops',
      'Build a personal assistant with calculator, search and database tools',
      'Build a personal AI assistant with persistent memory and MySQL',
      'Build a college document question-answering system using RAG',
      'Build an autonomous research assistant that plans, searches and analyzes',
      'Build a multi-agent research and report-generation system',
      'Build a stateful customer-support agent using LangGraph',
      'Build a browser-based research agent connected to an MCP tool server',
      'Deploy a production-style agent application with Docker & FastAPI',
      'Design a future-oriented intelligent system architecture'
    ],
    programUrl: '/agentic-ai/index.html'
  },
  {
    id: 'gen-ai',
    title: 'Generative AI and Large Language Models',
    shortName: 'Gen AI',
    tagline: 'Transformer architectures, RAG pipelines, fine-tuning, and enterprise LLM deployment.',
    category: 'Artificial Intelligence',
    badge: 'Locked',
    isLocked: true,
    duration: '10 Weeks',
    level: 'Advanced',
    rating: 4.9,
    reviewsCount: 1420,
    studentsCount: '4,500+ Enrolled',
    icon: 'Cpu',
    image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80',
    overview: 'Production-grade Generative AI engineering covering foundation models, retrieval-augmented generation (RAG), vector indexing, and quantized fine-tuning (LoRA/QLoRA) for real-world business applications.',
    topics: [
      'Transformers Architecture and Self-Attention Mechanics',
      'Advanced Prompt Engineering and In-Context Reasoning',
      'RAG Architecture with LangChain, LlamaIndex, and Vector DBs',
      'Vector Search Optimization: ChromaDB, Pinecone, and Qdrant',
      'Parameter-Efficient Fine-Tuning (PEFT, LoRA, QLoRA) on Llama 3',
      'Multimodal Processing: Vision-Language and Audio Models',
      'Model Evaluation, Guardrails, and FastAPI Production Serving'
    ],
    techStack: ['OpenAI', 'LangChain', 'LlamaIndex', 'Hugging Face', 'ChromaDB', 'PyTorch', 'vLLM', 'FastAPI'],
    careerRoles: ['Generative AI Engineer', 'AI Solutions Architect', 'LLM Application Developer'],
    projects: [
      'Enterprise Document Intelligence RAG Engine',
      'Automated Code Review and Refactoring Agent',
      'Domain-Specific Fine-Tuned Llama 3 Model'
    ]
  },
  {
    id: 'aws-devops',
    title: 'AWS Cloud Architecture and DevOps',
    shortName: 'AWS & DevOps',
    tagline: 'Enterprise cloud infrastructure, container orchestration, and automated CI/CD pipelines.',
    category: 'Cloud & Infrastructure',
    badge: 'Open for Admission',
    isLocked: false,
    duration: '12 Days / 120 Hours',
    level: 'Industrial Professional',
    rating: 4.96,
    reviewsCount: 3120,
    studentsCount: '4,200+ Enrolled',
    icon: 'Cloud',
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    overview: 'Production-grade enterprise cloud infrastructure, container orchestration, microservices, and automated CI/CD pipelines. Build and deploy the flagship Cloud Student Management System across AWS EC2, RDS MySQL, S3, Application Load Balancers, CloudWatch, Docker, Kubernetes, and automated deployment pipelines.',
    topics: [
      'Module 01: AWS Account Creation, IAM Security & Capstone Inception',
      'Module 02: Linux Systems, VPC Networking & EC2 Compute Provisioning',
      'Module 03: Relational Database Architecture (RDS MySQL) & Node.js API',
      'Module 04: Object Storage & Media Asset Management with Amazon S3',
      'Module 05: High Availability with Application Load Balancer & Auto Scaling',
      'Module 06: System Telemetry, CloudWatch Stress Alarms & SNS Alerting',
      'Module 07: Docker Containerization for React Frontend & Node.js Backend',
      'Module 08: Multi-Container Docker Compose & Registry Publishing',
      'Module 09: Kubernetes Foundations: Pods, ReplicaSets & Deployments',
      'Module 10: Advanced Kubernetes: ConfigMaps, Secrets, Services & Self-Healing',
      'Module 11: Serverless Architecture: AWS Lambda, API Gateway & EventBridge',
      'Module 12: End-to-End CI/CD Automation (CodePipeline, CodeBuild) & 100-Mark Capstone'
    ],
    phases: [
      {
        phaseNumber: 1,
        title: 'Phase 1: Cloud & Compute Foundations',
        weeks: 'Days 1–4',
        modules: [
          {
            moduleNumber: 'Module 01',
            title: 'AWS Account Creation, IAM Security & Capstone Inception',
            objective: 'Complete 11-step account creation with DigiLocker, root MFA, IAM admin user, CLI v2, and capstone planning.',
            topics: [
              'AWS Account Creation: 11-Step Walkthrough with DigiLocker',
              'Cloud Computing Fundamentals: On-Premise vs Cloud & Service Models',
              'AWS Global Infrastructure: Regions, Availability Zones & Edge Network',
              'AWS Free Tier Architecture, Cost Guardrails & Billing Budgets',
              'Securing the AWS Root Account: Virtual MFA Authenticator Setup',
              'IAM Architecture: Administrative Users, Groups & Least Privilege',
              'AWS Management Console Navigation & CloudShell Browser Terminal',
              'AWS CLI v2 Installation, Configuration & Security Credential Verification',
              'Capstone Project Planning: Architecture of Student Management System',
              'Local Development Environment: Node.js, Git, VS Code & AWS Toolkit',
              'Hands-on Lab: Setting CloudWatch Billing Alert & Verifying CLI Access',
              'Module 1 Assessment, Evaluation Rubric & Bridge to Module 2'
            ],
            practical: 'Create AWS account with DigiLocker, configure MFA, create IAM admin user, configure AWS CLI v2, and launch CloudWatch billing alarm.',
            status: 'active',
            dayNumber: 1,
            url: '/aws-devops/day-1/part1.html'
          },
          {
            moduleNumber: 'Module 02',
            title: 'Linux Systems, VPC Networking & EC2 Compute Provisioning',
            objective: 'Master Linux system administration, custom VPC networks, security groups, and Amazon EC2 instances.',
            topics: [
              'Linux Shell Fundamentals: File Systems, Permissions & Process Control',
              'Custom VPC Architecture: Public Subnets, Internet Gateways & Route Tables',
              'Security Group Ingress/Egress Rules & Network Access Control Lists',
              'Amazon EC2 Instance Types, AMI Selection & Key Pair Generation',
              'SSH Remote Management & Elastic IP Allocation'
            ],
            practical: 'Provision an Ubuntu EC2 compute instance in a custom VPC with hardened security groups.',
            status: 'pending',
            dayNumber: 2
          },
          {
            moduleNumber: 'Module 03',
            title: 'Relational Database Architecture (RDS MySQL) & Node.js API',
            objective: 'Deploy managed relational databases and build secure RESTful services.',
            topics: [
              'Amazon RDS Architecture: MySQL Engine, Multi-AZ Replicas & Subnet Groups',
              'Database Security Groups, Private Networking & Parameter Groups',
              'Node.js REST API Architecture with Express & Database Connection Pools',
              'PM2 Production Process Manager: Clustering & Auto-Restart'
            ],
            practical: 'Connect a Node.js REST API service to an Amazon RDS MySQL database and execute migrations.',
            status: 'pending',
            dayNumber: 3
          },
          {
            moduleNumber: 'Module 04',
            title: 'Retrieval-Augmented Generation (RAG)',
            objective: 'Master document ingestion, overlapping chunks, embeddings, vector databases, two-stage RAG, and Hybrid/Agentic RAG.',
            topics: [
              'Amazon S3 Bucket Architecture, Naming Rules & Storage Classes',
              'Bucket Policies, Access Control Lists & Public Access Blocking',
              'Direct File Uploads with Presigned URLs and AWS SDK',
              'Static Website Hosting for Vite React Single Page Applications'
            ],
            practical: 'Implement S3 bucket storage for student identification photos and course documents.',
            status: 'pending',
            dayNumber: 4
          }
        ]
      },
      {
        phaseNumber: 2,
        title: 'Phase 2: Scalability, Telemetry & Serverless',
        weeks: 'Days 5–7',
        modules: [
          {
            moduleNumber: 'Module 05',
            title: 'LangChain Framework & RAG Engineering',
            objective: 'Build real RAG apps connecting PDF loaders, Chroma, LCEL pipes, FastAPI + React, and LangGraph.',
            topics: [
              'Application Load Balancer (ALB) Architecture & Listeners',
              'Target Groups, Health Check Endpoints & Path-Based Routing',
              'EC2 Launch Templates & Machine Image (AMI) Creation',
              'Auto Scaling Group (ASG) Dynamic Scaling Policies'
            ],
            practical: 'Deploy an Application Load Balancer with dual-AZ Auto Scaling EC2 instances.',
            status: 'pending',
            dayNumber: 5
          },
          {
            moduleNumber: 'Module 06',
            title: 'System Telemetry, CloudWatch Stress Alarms & SNS Alerting',
            objective: 'Establish proactive monitoring and real-time incident alerting.',
            topics: [
              'CloudWatch Metrics: CPUUtilization, NetworkIn, and DiskSpace',
              'Synthetic Load Testing: High-CPU Stress Generation on Linux',
              'CloudWatch Alarms & State Transition Conditions',
              'Amazon SNS Topic Subscriptions & Automated Email Delivery'
            ],
            practical: 'Configure a CloudWatch high-CPU alarm that automatically triggers an SNS email notification.',
            status: 'pending',
            dayNumber: 6
          },
          {
            moduleNumber: 'Module 07',
            title: 'Docker Containerization for React Frontend & Node.js Backend',
            objective: 'Package full-stack applications into portable, reproducible container images.',
            topics: [
              'Docker Architecture: Daemon, Engine, Images & Containers',
              'Multi-Stage Dockerfile for Vite React with Nginx Alpine',
              'Optimized Node.js API Dockerfile with Production Dependencies',
              'Container Networking, Port Forwarding & Host Volumes'
            ],
            practical: 'Containerize both frontend and backend microservices and test locally with Docker.',
            status: 'pending',
            dayNumber: 7
          }
        ]
      },
      {
        phaseNumber: 3,
        title: 'Phase 3: Container Orchestration & Serverless',
        weeks: 'Days 8–10',
        modules: [
          {
            moduleNumber: 'Module 08',
            title: 'Multi-Container Docker Compose & Registry Publishing',
            objective: 'Orchestrate multi-service environments and distribute images via Docker Hub.',
            topics: [
              'Docker Compose Specification: Services, Networks & Volumes',
              'Environment Variable Injection & Secrets Management',
              'Docker Hub Authentication, Image Tagging & Push Workflows',
              'Local Full-Stack Cluster Spin-Up with Single Command'
            ],
            practical: 'Write docker-compose.yml to run React, Node.js API, and MySQL together in unified network.',
            status: 'pending',
            dayNumber: 8
          },
          {
            moduleNumber: 'Module 09',
            title: 'Kubernetes Foundations: Pods, ReplicaSets & Deployments',
            objective: 'Master container orchestration and zero-downtime rolling updates.',
            topics: [
              'Kubernetes Architecture: Control Plane, Kubelet & Worker Nodes',
              'kubectl CLI Operations and Context Switching',
              'Declarative YAML Manifests for Pods & ReplicaSets',
              'Deployment Controller: Rolling Updates, Rollbacks & Scaling'
            ],
            practical: 'Deploy a multi-replica student portal deployment onto a Kubernetes cluster with zero downtime.',
            status: 'pending',
            dayNumber: 9
          },
          {
            moduleNumber: 'Module 10',
            title: 'Advanced Kubernetes: ConfigMaps, Secrets, Services & Self-Healing',
            objective: 'Secure configurations and implement resilient cluster networking.',
            topics: [
              'ClusterIP, NodePort & LoadBalancer Kubernetes Services',
              'Externalized Configuration with ConfigMaps',
              'Base64 Encrypted Secrets for Database Credentials',
              'Liveness and Readiness Probes for Automated Self-Healing',
              'Namespace Isolation for Multi-Tenant Environments'
            ],
            practical: 'Implement Kubernetes Services, ConfigMaps, Secrets, and verify automatic self-healing pod recovery.',
            status: 'pending',
            dayNumber: 10
          }
        ]
      },
      {
        phaseNumber: 4,
        title: 'Phase 4: Serverless Integration & CI/CD Delivery',
        weeks: 'Days 11–12',
        modules: [
          {
            moduleNumber: 'Module 11',
            title: 'Serverless Architecture: AWS Lambda, API Gateway & EventBridge',
            objective: 'Build event-driven microservices without managing server infrastructure.',
            topics: [
              'Serverless Computing Principles & AWS Lambda Architecture',
              'HTTP API Gateway Integration with Lambda Function Handlers',
              'Event-Driven Automation: S3 Upload Triggers for Image Resizing',
              'Scheduled Cron Automation with Amazon EventBridge Rules'
            ],
            practical: 'Build an AWS Lambda function triggered by API Gateway and an S3 bucket file upload event.',
            status: 'pending',
            dayNumber: 11
          },
          {
            moduleNumber: 'Module 12',
            title: 'End-to-End CI/CD Automation (CodePipeline, CodeBuild) & 100-Mark Capstone',
            objective: 'Automate build, test, and release workflows with production defense evaluation.',
            topics: [
              'Continuous Integration & Continuous Delivery (CI/CD) Principles',
              'AWS CodePipeline Architecture: Source, Build & Deploy Stages',
              'AWS CodeBuild Specification: buildspec.yml Phases & Artifacts',
              'Automated Static S3 Sync or Containerized EC2 Deployment',
              'Capstone Project Live Demonstration & 100-Mark Rubric Defense'
            ],
            practical: 'Implement an end-to-end automated CI/CD pipeline that builds and deploys upon GitHub push.',
            status: 'pending',
            dayNumber: 12
          }
        ]
      }
    ],
    techStack: ['AWS', 'Amazon EC2', 'Amazon RDS', 'Amazon S3', 'ALB & ASG', 'CloudWatch & SNS', 'Docker & Compose', 'Kubernetes', 'AWS Lambda', 'CodePipeline', 'Node.js', 'React'],
    careerRoles: ['Cloud Solutions Architect', 'DevOps Engineer', 'Site Reliability Engineer', 'Platform Engineer'],
    projects: [
      'AWS Account Security Hardening, MFA, IAM Admin & Budget Guardrails',
    'VPC Network Topology, Custom Subnets & Linux EC2 Compute Node',
    'Relational Data Tier with Managed Amazon RDS MySQL & Node.js API',
    'Object Storage Integration with Amazon S3 & Static Web Asset Hosting',
    'High Availability Architecture with Application Load Balancer & Auto Scaling',
    'CloudWatch Metric Dashboards, Stress Alarms & Automated SNS Email Alerts',
    'Full-Stack Multi-Stage Docker Containerization (React & Node.js)',
    'Multi-Container Orchestration with Docker Compose & Docker Hub Publishing',
    'Kubernetes Pod Scheduling, Deployments & Zero-Downtime Rolling Updates',
    'Kubernetes ConfigMaps, Secrets, NodePort Services & Self-Healing Probes',
    'Serverless Architecture with AWS Lambda, API Gateway & EventBridge Triggers',
    'Automated Continuous Delivery Pipeline with AWS CodePipeline & CodeBuild'
    ],
  programUrl: '/aws-devops/index.html'
  },
{
  id: 'mern-stack',
    title: 'MERN Stack Web Engineering',
      shortName: 'MERN Stack',
        tagline: 'Full-stack application development with MongoDB, Express, React, and Node.js.',
          category: 'Web Development',
            badge: 'Locked',
              isLocked: true,
                duration: '12 Weeks',
                  level: 'Beginner to Intermediate',
                    rating: 4.92,
                      reviewsCount: 3410,
                        studentsCount: '11,400+ Enrolled',
                          icon: 'Code2',
                            image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
                              overview: 'End-to-end web software engineering with TypeScript, modern React architecture, RESTful API design with Express, and scalable document storage with MongoDB.',
                                topics: [
                                  'Modern TypeScript and Asynchronous JavaScript Architecture',
                                  'React: Component Architecture, Custom Hooks, and State Stores',
                                  'Backend REST API Design with Node.js and Express',
                                  'Database Modeling, Aggregations, and Indexing with MongoDB',
                                  'JWT Authentication, Session Management, and Role-Based Access Control',
                                  'Real-Time WebSockets for Live Collaboration and Feeds',
                                  'Automated Testing, Docker Containerization, and Cloud Deployment'
                                ],
                                  techStack: ['React', 'Node.js', 'Express', 'MongoDB', 'TypeScript', 'Tailwind CSS', 'Docker', 'Vite'],
                                    careerRoles: ['Full Stack Developer', 'MERN Engineer', 'Frontend Engineer', 'Backend Developer'],
                                      projects: [
                                        'Enterprise SaaS E-Commerce Platform with Stripe Integration',
                                        'Real-Time Team Collaboration Workspace with WebSockets',
                                        'Multi-Tenant Customer Support Portal with RBAC'
                                      ]
},
{
  id: 'python-fullstack',
    title: 'Python Full Stack Development',
      shortName: 'Python Full Stack',
        tagline: 'Python, Django, FastAPI, PostgreSQL, and modern frontend web interfaces.',
          category: 'Web Development',
            badge: 'Locked',
              isLocked: true,
                duration: '12 Weeks',
                  level: 'Beginner to Advanced',
                    rating: 4.89,
                      reviewsCount: 2680,
                        studentsCount: '9,200+ Enrolled',
                          icon: 'Terminal',
                            image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80',
                              overview: 'Full-spectrum Python software engineering combining robust Django and FastAPI backends, relational database architecture with PostgreSQL, and modern reactive frontends.',
                                topics: [
                                  'Python: Object-Oriented Design, Asynchronous Programming, and Typing',
                                  'Relational Database Modeling and Migrations with PostgreSQL',
                                  'Enterprise Backend Development with Django and Django REST Framework',
                                  'High-Performance Async Microservices with FastAPI and Pydantic',
                                  'Asynchronous Task Queues with Celery and Redis',
                                  'Client Integration with Modern React and REST Endpoints',
                                  'Unit and Integration Testing with PyTest and Docker Deployment'
                                ],
                                  techStack: ['Python', 'FastAPI', 'Django', 'PostgreSQL', 'Redis', 'Celery', 'React', 'Docker'],
                                    careerRoles: ['Python Full Stack Developer', 'Backend Software Engineer', 'API Developer'],
                                      projects: [
                                        'Financial Transaction Analytics Dashboard with Async Celery Workers',
                                        'Enterprise Resource Planning API with ACID Guarantees',
                                        'Cloud File Storage and Sharing Platform with Presigned URLs'
                                      ]
},
{
  id: 'java-fullstack',
    title: 'Java Full Stack Development',
      shortName: 'Java Full Stack',
        tagline: 'Java 21, Spring Boot 3, Microservices Architecture, Kafka, and Reactive UI.',
          category: 'Web Development',
            badge: 'Locked',
              isLocked: true,
                duration: '14 Weeks',
                  level: 'Intermediate to Advanced',
                    rating: 4.91,
                      reviewsCount: 3100,
                        studentsCount: '10,500+ Enrolled',
                          icon: 'Layers',
                            image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
                              overview: 'Enterprise-grade distributed system development using modern Java 21, Spring Boot 3, Hibernate JPA, Apache Kafka event streams, and reactive frontend clients.',
                                topics: [
                                  'Java 21: Virtual Threads, Concurrency, and Stream API',
                                  'Spring Boot 3 Core, Spring Data JPA, and Hibernate Persistence',
                                  'Microservices Architecture: Service Discovery, Routing, and Resilience',
                                  'Event-Driven Systems and Message Streaming with Apache Kafka',
                                  'Spring Security 6 with OAuth 2.0 and JWT Authorization',
                                  'Client Integration with React and OpenAPI Specifications',
                                  'Integration Testing with JUnit 5, Mockito, and Testcontainers'
                                ],
                                  techStack: ['Java 21', 'Spring Boot 3', 'Spring Cloud', 'Hibernate', 'Kafka', 'PostgreSQL', 'Docker', 'React'],
                                    careerRoles: ['Java Full Stack Developer', 'Enterprise Backend Architect', 'Software Engineer'],
                                      projects: [
                                        'Distributed Banking Microservices Engine with Kafka Event Sourcing',
                                        'Healthcare Management and Appointment Scheduling System',
                                        'Order Fulfillment Microservices with Circuit Breakers'
                                      ]
},
{
  id: 'design-thinking',
    title: 'Design Thinking and UI/UX Strategy',
      shortName: 'Design Thinking',
        tagline: 'User research, information architecture, Figma design systems, and usability testing.',
          category: 'Design & Product',
            badge: 'Locked',
              isLocked: true,
                duration: '6 Weeks',
                  level: 'All Levels',
                    rating: 4.87,
                      reviewsCount: 1120,
                        studentsCount: '3,800+ Enrolled',
                          icon: 'Palette',
                            image: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=800&q=80',
                              overview: 'Human-centered product design methodology. Master empathy mapping, rapid prototyping in Figma, comprehensive design systems, heuristic evaluations, and developer handoffs.',
                                topics: [
                                  'The 5 Stages of Design Thinking: Empathize, Define, Ideate, Prototype, Test',
                                  'User Research Methodologies, Journey Maps, and Empathy Matrices',
                                  'Information Architecture and User Flow Modeling',
                                  'Advanced Figma: Auto Layout, Component Variants, and Token Systems',
                                  'Design System Architecture and WCAG 2.1 Accessibility Standards',
                                  'Usability Testing, Heuristic Reviews, and Iterative Validation',
                                  'Design-to-Code Handoff Specifications for Development Teams'
                                ],
                                  techStack: ['Figma', 'FigJam', 'Miro', 'Maze', 'Notion', 'Design Tokens'],
                                    careerRoles: ['UI/UX Designer', 'Product Designer', 'UX Researcher', 'Design Systems Specialist'],
                                      projects: [
                                        'Complete Redesign of a Healthcare Telemedicine Mobile Flow',
                                        'Enterprise SaaS Design System with 60+ Reusable Components',
                                        'Fintech Investment Portal Prototype with Tested User Usability'
                                      ]
},
{
  id: 'app-development',
    title: 'Mobile App Development (React Native & Flutter)',
      shortName: 'App (React Native & Flutter)',
        tagline: 'Cross-platform mobile applications for iOS and Android from single codebases.',
          category: 'Mobile Development',
            badge: 'Locked',
              isLocked: true,
                duration: '10 Weeks',
                  level: 'Intermediate',
                    rating: 4.93,
                      reviewsCount: 2240,
                        studentsCount: '7,100+ Enrolled',
                          icon: 'Smartphone',
                            image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=800&q=80',
                              overview: 'Production cross-platform mobile engineering covering both React Native (Expo) and Flutter (Dart). Access native hardware, manage offline storage, and publish to app stores.',
                                topics: [
                                  'Cross-Platform UI Architecture: React Native Components vs Dart Widgets',
                                  'Navigation Systems: Stacks, Tabs, and Deep Linking',
                                  'State Management: Redux Toolkit (React Native) and Bloc/Provider (Flutter)',
                                  'Native Device Hardware Integration: Camera, Geolocation, and Biometrics',
                                  'Offline Storage and Data Caching with SQLite and AsyncStorage',
                                  'Push Notifications via Firebase Cloud Messaging',
                                  'Automated App Builds, Signing, and App Store / Play Store Deployment'
                                ],
                                  techStack: ['React Native', 'Flutter', 'Dart', 'Expo', 'Firebase', 'SQLite', 'Redux', 'TypeScript'],
                                    careerRoles: ['Mobile Application Developer', 'React Native Engineer', 'Flutter Specialist'],
                                      projects: [
                                        'On-Demand Logistics Application with Real-Time Geolocation',
                                        'Personal Finance and Expense Tracker with Offline Data Synchronization',
                                        'Media Streaming Application with Background Audio Service'
                                      ]
}
];

export const statistics = [
  { label: 'Students Trained', value: '150,000+' },
  { label: 'Partner Colleges', value: '500+' },
  { label: 'Industry Mentors', value: '350+' },
  { label: 'Placement Rate', value: '94%' }
];

export const whyChooseBrainovision = [
  {
    title: 'AICTE and APSCHE Recognized',
    description: 'Accredited skill training initiatives with verified academic credit recommendations.'
  },
  {
    title: 'Production Repository Focus',
    description: 'Every module is validated with runnable code repositories, automated tests, and deployments.'
  },
  {
    title: 'Direct Industry Mentorship',
    description: 'Regular live technical code reviews and architectural guidance from practicing engineers.'
  },
  {
    title: 'Placement and Career Network',
    description: 'Technical interview preparation, verified portfolio reviews, and corporate recruitment drives.'
  }
];
