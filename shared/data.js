// What the site says about Shreyaan, in one place. The main page and the terminal read it (the résumé page keeps
// its own copy for now: resume/index.html).
// Themes may restyle and re-voice it (SKIN.content in main/), but the facts live here.
window.PORTFOLIO = {
  name: "Shreyaan Pathak",
  // the DRAM bank's picture: put the photo at shared/face.png (or .jpg) and set this to '../shared/face.png'; until
  // then the bank spells the name
  photo: null,
  email: "pathak.shr@northeastern.edu",
  linkedin: "https://www.linkedin.com/in/shreyaanpathak/",
  where: "Seattle, WA",

  // research first: each research thread is its own project
  projects: [
    {
      cls: "a",
      seed: "gpu-memory-llm-training",
      name: "Saving GPU memory",
      kind: "research",
      body: "Designing ways to save GPU memory during large-scale distributed LLM training, working directly with CUDA and NCCL.",
      stack: ["CUDA", "NCCL", "C++"],
    },
    {
      cls: "b",
      seed: "profiling-kernel-drivers",
      name: "Profiling the kernel",
      kind: "research",
      body: "Profiling multi-threaded programs and kernel drivers across a distributed system, with weekly standups alongside professors and a group of five.",
      stack: ["Linux", "perf", "MPI"],
    },
    {
      cls: "c",
      seed: "sql-write-ahead-log",
      name: "A write-ahead log",
      kind: "research",
      body: "A write-ahead logging algorithm for a lightweight SQL database management system, so every commit survives a crash.",
      stack: ["C++", "SQL"],
    },
    {
      cls: "d",
      seed: "redis-network-caching",
      name: "Redis, redesigned",
      kind: "research",
      body: "A system that redesigns Redis and network caching, built on TCP/IP in C and Python.",
      stack: ["C", "Python", "TCP/IP"],
    },
  ],

  // right now: what each SIMD lane holds (learning + building = shipping)
  now: {
    fields: ["caching", "LLM memory", "databases", "systems"],
    learning: [
      "B-epsilon trees",
      "NCCL and CUDA",
      "Write-ahead logs",
      "perf and MPI",
    ],
    building: [
      "In-memory Bε-trees",
      "GPU memory saving",
      "A SQL engine’s WAL",
      "Kernel profiling",
    ],
    shipping: [
      "Better caching",
      "Bigger models per GPU",
      "Commits that survive",
      "Faster hot paths",
    ],
  },

  skills: {
    python:
      "REST APIs at empowerreg.ai, agents at Flipkart, data tooling everywhere.",
    "c++": "The write-ahead logging algorithm for a lightweight SQL database.",
    linux: "Profiling kernel drivers and multi-threaded programs in research.",
    docker: "The production pipeline I designed at empowerreg.ai.",
    c: "The Redis and network caching redesign.",
    sql: "Databases behind REST APIs, and a SQL engine with its own WAL.",
    redis: "Redesigned it, along with network caching, in research.",
    git: "GitHub CI/CD for a production pipeline.",
    cuda: "Saving GPU memory during distributed LLM training.",
    pytorch:
      "Deep learning at Microsoft, ML workflows at empowerreg.ai, keyword extraction at Flipkart.",
    azure:
      "Microsoft research, Flipkart queries and a production pipeline all ran on it.",
    nccl: "How GPUs talk to each other during distributed LLM training.",
    mpi: "Profiling a distributed system in research.",
    perf: "Profiling multi-threaded programs and kernel drivers.",
    pandas: "Pre-processing images and e-commerce queries.",
    go: "Microservices for empowerreg.ai’s first production release.",
    "node.js": "Microservices for empowerreg.ai’s first production release.",
    opencv:
      "Pre-processing skin lesion and underwater images for model training.",
    "tcp/ip": "The network half of the caching redesign.",
    tensorflow: "Training deep learning models at Microsoft.",
    langchain: "ML workflows demoed at fundraising events.",
    "hugging face":
      "Extracting e-commerce keywords from user queries at Flipkart.",
    rag: "AI agents for medical regulation software.",
    mcp: "Agent tooling at empowerreg.ai.",
    "ci/cd": "Docker, GitHub and Azure, wired into one pipeline.",
    rest: "Python RESTful APIs joined to Node.js and Go services.",
  },
  // where each skill sits in the cistern (iceberg hashing): level 1 blocks, level 2 bins, level 3 chains
  cistern: {
    l1: [
      ["python", "c++", "linux", "docker"],
      ["c", "sql", "redis", "git"],
      ["cuda", "pytorch", "azure"],
      ["nccl", "mpi", "perf", "pandas"],
      ["go", "node.js", "opencv"],
    ],
    l2: [["tcp/ip", "tensorflow"], ["langchain", "hugging face"], ["rag"]],
    l3: [["mcp"], ["ci/cd", "rest"], []],
    home: {
      "tcp/ip": 1,
      tensorflow: 2,
      langchain: 0,
      "hugging face": 3,
      rag: 1,
      mcp: 0,
      "ci/cd": 3,
      rest: 1,
    }, // the full level 1 block each overflowed key hashed to
    choice: {
      "tcp/ip": [0, 1],
      tensorflow: [0, 2],
      langchain: [1, 2],
      "hugging face": [0, 1],
      rag: [2, 0],
      mcp: [0, 1],
      "ci/cd": [1, 0],
      rest: [0, 1],
    },
    try: ["python", "tensorflow", "rest", "haskell"],
  },

  // experience, oldest first (the WAL)
  wal: [
    {
      yr: "2019",
      t: "ML Research Contributor, Microsoft",
      d: "Computer vision research with Microsoft and NOAA data scientists. Two published papers: skin cancer detection and marine ecosystem health.",
    },
    {
      yr: "2023",
      t: "BS Computer Science, Northeastern University",
      d: "Class of 2027. Databases and systems, and how memory decides how fast both go.",
    },
    {
      yr: "2024",
      t: "R&D Intern, AI Agents, Flipkart",
      d: "An agentic system that researches electronics for shoppers, projected at $36M in additional revenue.",
    },
    {
      yr: "2025",
      t: "AI Software Engineering Intern, empowerreg.ai",
      d: "Joined Python REST APIs and SQL to Node.js and Go services for the first production release, demoed to VCs raising $400k.",
    },
    {
      yr: "2025",
      t: "Student Researcher, Systems, Northeastern",
      d: "GPU memory for distributed LLM training, kernel profiling, a SQL write-ahead log and a Redis redesign.",
    },
    {
      yr: "2026",
      t: "Software Engineering Intern, Microsoft",
      d: "Windows Servicing and Delivery. Reference software for running AI models locally, and a patch for a denial-of-service bug on 1.5 billion devices.",
    },
  ],

  // what the writing graph holds (DiskANN): papers, research and work, placed on a 1000 x 656 map
  writing: {
    clusters: [
      ["DATABASES", 40, 44],
      ["MACHINE LEARNING", 760, 44],
      ["SYSTEMS", 520, 636],
    ],
    nodes: [
      {
        t: "Write-ahead logging",
        k: "research",
        x: 180,
        y: 190,
        w: "durability crash disk wal database recovery survive sql commit",
      },
      {
        t: "Redis, redesigned",
        k: "research",
        x: 330,
        y: 110,
        w: "cache caching redis network memory tcp latency",
      },
      {
        t: "Bε-trees in memory",
        k: "now",
        x: 110,
        y: 350,
        w: "cache caching tree memory database index buffer",
      },
      {
        t: "SQL engine internals",
        k: "research",
        x: 300,
        y: 420,
        w: "database sql query index storage engine",
      },
      {
        t: "Profiling with perf",
        k: "research",
        x: 450,
        y: 560,
        w: "latency performance profiling perf kernel slow threads",
      },
      {
        t: "GPU memory, LLM training",
        k: "research",
        x: 520,
        y: 380,
        w: "gpu memory cuda nccl llm training distributed cache",
      },
      {
        t: "Kernel drivers and MPI",
        k: "research",
        x: 660,
        y: 540,
        w: "kernel drivers mpi distributed linux systems",
      },
      {
        t: "Genomic index load-balancing",
        k: "paper",
        x: 520,
        y: 200,
        w: "distributed index load balancing similarity genomic search",
      },
      {
        t: "Skin lesion detection bias",
        k: "paper",
        x: 720,
        y: 130,
        w: "vision skin cancer lesion bias detection dataset ml",
      },
      {
        t: "Underwater fish dataset",
        k: "paper",
        x: 860,
        y: 270,
        w: "vision dataset underwater fish crab puget sound ml",
      },
      {
        t: "Agents at Flipkart",
        k: "work",
        x: 770,
        y: 420,
        w: "llm agents ai search e-commerce keywords retrieval",
      },
      {
        t: "RAG for regulation",
        k: "work",
        x: 880,
        y: 560,
        w: "rag retrieval llm agents embeddings semantic search",
      },
      {
        t: "Windows DoS patch",
        k: "work",
        x: 160,
        y: 560,
        w: "security windows denial service crash bug patch",
      },
    ],
    entry: 7,
    edges: [
      [0, 1],
      [0, 2],
      [1, 7],
      [2, 12],
      [2, 3],
      [3, 4],
      [3, 5],
      [4, 5],
      [4, 6],
      [5, 6],
      [5, 7],
      [5, 10],
      [7, 8],
      [8, 9],
      [8, 10],
      [9, 10],
      [9, 11],
      [10, 11],
      [6, 11],
      [0, 3],
      [3, 12],
      [1, 8],
      [6, 10],
    ],
    try: [
      "how do databases survive crashes",
      "gpu memory",
      "why is my p99 slow",
      "caching",
    ],
  },

  faq: [
    [
      "What do you build?",
      "Systems that keep data close: caches, databases and memory for LLM training, measured all the way down to the p99.",
    ],
    [
      "What are you working on right now?",
      "In-memory Bε-trees for better caching, and how GPUs share memory during distributed training.",
    ],
    [
      "Are you looking for work?",
      "Yes. I graduate in 2027, and I want to work on databases, caching or LLM inference.",
    ],
    [
      "What fix are you proudest of?",
      "A denial-of-service vulnerability in Windows, patched during my Microsoft internship. It reached 1.5 billion devices.",
    ],
    [
      "How do I reach you?",
      "Email is fastest: pathak.shr@northeastern.edu. I reply within two days.",
    ],
  ],

  publications: [
    "Similarity-Based Load-Balancing for Distributed Genomic Indices",
    "Improving Lesion Detection by exploring bias on Skin Lesion dataset",
    "A labeled data set of underwater images of fish and crab species from five mesohabitats in Puget Sound WA USA",
  ],

  // the sections of the main page and the chip each one hangs off (keep in step with main/index.html)
  sections: [
    { id: "hero", chip: "DRAM", name: "Home" },
    { id: "now", chip: "CPU", name: "Right now" },
    { id: "projects", chip: "PCH", name: "Projects" },
    { id: "skills", chip: "DPU", name: "Skills" },
    { id: "experience", chip: "SSD", name: "Experience" },
    { id: "writing", chip: "NAND", name: "Writing" },
    { id: "faq", chip: "GPU", name: "FAQ" },
    { id: "contact", chip: "NIC", name: "Contact" },
  ],
};
