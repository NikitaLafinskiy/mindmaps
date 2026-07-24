# AWS: Step Functions &amp; App Services Mindmap

```mermaid
mindmap
  root(("AWS: Step Functions &amp; App Services"))
    ("Step Functions")
      ("Model workflows as JSON-defined, visualizable state machines; started via an SDK call, API Gateway, or EventBridge")
      ("Vs. writing orchestration logic in Lambda: achieves the same coordination (calling multiple services, running steps in parallel) without extra glue code")
      ("State machines are built from task states; common state types: Choice (branch on a condition), Pass (forward data from the previous state unchanged), Wait (delay), Parallel (run multiple branches concurrently)")
      ("Error handling belongs in the Step Function definition, not inside the Lambda, so the workflow can react properly: 'Catch' (transition to a failure state) or 'Retry' (retry the failing state)")
      ("'.waitForTaskToken': append to a resource ARN so the state machine pauses until an external service calls back with 'SendTaskSuccess'/'SendTaskFailure' (carrying the taskToken) — a PUSH-based pattern (you push a task to a queue, a worker polls, does the work, then responds)")
      ("Activity Tasks: a similar goal to waitForTaskToken but PULL-based — a compute service polls Step Functions itself for the next task to perform")
      ("Workflow types: Standard (default, exactly-once execution — use for non-idempotent actions like payment processing) vs Express (higher throughput, at-least-once semantics)")
    ("AppSync &amp; Amplify")
      ("AWS AppSync: managed service for building GraphQL APIs; also usable to build WebSocket-based real-time APIs")
      ("AWS Amplify: simplifies building/deploying/testing web &amp; mobile apps — can auto-generate frontend components and hosts the app (comparable to Netlify)")
    ("Elasticity Concepts")
      ("Elasticity = cloud resources instantly growing/shrinking to match actual demand, vs. traditional fixed-capacity data centers paid for regardless of use")
      ("Time-based elasticity: turn resources off when not needed (e.g. a dev environment only needed business hours)")
      ("Volume-based elasticity: scale capacity (compute/storage/throughput) to match demand intensity — best AWS tool for this on EC2 is an ASG")
```
