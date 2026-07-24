# AWS: Elastic Beanstalk Mindmap

```mermaid
mindmap
  root(("AWS: Elastic Beanstalk"))
    ("Fundamentals")
      ("Elastic Beanstalk: a fully managed PaaS giving one interface over EC2/ASG/ELB/RDS etc., handling capacity provisioning, LB config, scaling, health monitoring, and instance config — the developer is mainly responsible for the application code")
      ("Beanstalk itself is free; you still pay for the underlying resources it provisions (EC2, ASG, ELB, RDS, etc.)")
      ("Rust (or any unsupported runtime): since Beanstalk doesn't support it natively, run it via a Docker image with the runtime installed instead")
    ("Tiers")
      ("Web server tier: classic architecture — a load balancer sends traffic to an ASG of EC2 web-server instances")
      ("Worker tier: EC2 workers pull messages from an SQS queue and process them; this environment scales based on queue message count rather than direct traffic")
      ("Integrating both tiers: the web tier pushes messages into the worker tier's SQS queue, so long-running work is offloaded from the request path to async worker processing")
    ("Deployment Options")
      ("All at once: updates every instance simultaneously — fastest, but causes downtime; good for quick iteration in dev environments where downtime is acceptable")
      ("Rolling: updates a batch of instances at a time, moving to the next once the current batch is healthy — reduces downtime but runs BELOW full capacity during the update")
      ("Rolling with additional batches: like Rolling, but spins up new instances first to hold capacity steady during the update (removed once done) — small extra cost, good for production")
      ("Immutable: builds an entirely new temporary ASG (validates one instance, then launches the rest), merges it into the current ASG (temporarily doubling capacity), then terminates all old-version instances and removes the temp ASG — zero downtime and fast rollback (just kill the new ASG), but doubles capacity temporarily and is the slowest, priciest option")
      ("Cost tiers: All at once and Rolling are free; Rolling-with-batches has a small extra cost (extra instances); Immutable costs more still (full capacity doubling)")
      ("Blue/Green: NOT a native Beanstalk feature — a manual pattern using two separate environments (blue = current v1, green = new v2 for testing) with Route53 weighted routing shifting traffic gradually, then a URL swap once green is validated; gives zero downtime and independent validation with easy rollback (redirect back to blue)")
      ("Canary testing (via traffic splitting): deploy the new version to a temporary same-capacity ASG, route a small traffic percentage to it via an ALB for a configurable window, monitor health with automated rollback on failure, then migrate the new instances into the main ASG and terminate the old version once validated")
    ("Environment Management")
      ("Swapping environment URLs: clone an environment (e.g. prod), test changes on the clone, then swap domains in one click to make it live and discard the old one — useful for testing a feature before making it public; avoid swapping mid-update, and use .zip (not .rar) for deployment bundles")
```
