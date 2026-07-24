# DevOps: Cloud Models &amp; Branching Strategies Mindmap

```mermaid
mindmap
  root(("DevOps: Cloud Models &amp; Branching"))
    ("Service Models")
      ("IaaS (Infrastructure as a Service): a 3rd party manages the physical hardware; the customer manages configuration/setup of virtualized hardware resources (e.g. EC2)")
      ("PaaS (Platform as a Service): the provider manages hosting entirely; the customer just writes code, no VM-scaling concerns (e.g. Elastic Beanstalk, Fargate, Lambda)")
      ("SaaS (Software as a Service): a fully-managed, ready-to-use application behind a subscription — no implementation needed, provider manages all the data (e.g. Gmail, Salesforce)")
    ("Cloud Deployment Types")
      ("Public cloud: infrastructure fully managed by a provider — no personal data center to run")
      ("Private cloud: a private data center using cloud-like tech (virtualization, orchestration) — more cost-effective at very large scale (e.g. 1000+ machines)")
      ("Hybrid cloud: a public cloud + a private cloud connected (VPN, Direct Connect, etc.) — useful when some data must stay private but the rest should leverage public cloud")
    ("Registries vs Repositories")
      ("Registry (e.g. Docker Hub) hosts many repositories; a Repository is one specific image with potentially many tags")
    ("Deployment Environments")
      ("Typical progression: Local → Dev → Pre-Prod/Staging → Prod")
    ("Branching Strategies")
      ("4 main strategies: Feature-based, Trunk-based, Gitflow, GitHub Flow")
      ("Feature branching: one isolated long-lived branch per feature — risk: hard to merge/integrate after many divergent commits (conflicts accumulate)")
      ("Trunk-based: frequent small commits straight to one main 'trunk' instead of long-lived feature branches — risk: unfinished features may leak into a release, requiring 'feature toggles' (checking app version/flag to conditionally show new functionality), which complicates development")
      ("Gitflow branches: Main (triggers prod CI/CD on release), Dev (frequent integration target, unfinished work hidden behind toggles), Feature (isolated dev, merges into Dev), Release (final polish/testing before merging Dev→Main), Hotfix (fast, isolated critical fixes straight off Main, bypassing Dev/Feature)")
      ("GitHub Flow: only a Main branch plus short-lived feature branches merged via pull request — discourages long-lived branches entirely; feature-based branching is a TECHNIQUE usable within either Gitflow or GitHub Flow, whereas GitHub Flow itself is a complete branching STRATEGY")
```
