# AWS: Identity, Cognito &amp; IAM Policies Mindmap

```mermaid
mindmap
  root(("AWS: Identity &amp; Access"))
    ("Cognito")
      ("Why Cognito when IAM exists: IAM manages access for people WITHIN an org; Cognito grants access to potentially hundreds/thousands of end-users of your APPLICATION")
      ("User Pools (CUP): a serverless user database for web/mobile apps handling sign-in; integrates with API Gateway/ALB — your backend calls CUP to register/authenticate users and gets back a JWT for authorizing later requests")
      ("CUP extra features: email/phone verification, blocking compromised users, Lambda Triggers (run custom logic — with user event info — on events like sign-in), Adaptive Authentication (risk-scores each sign-in attempt and can force MFA or block suspicious ones)")
      ("Identity Pools: hand users temporary AWS credentials for DIRECT access to AWS resources (e.g. a browser writing straight to S3 with no backend in between)")
      ("Identity Pool access types: Cognito User Pool-authenticated users, developer custom-authenticated users, and unauthenticated/guest access")
      ("Identity Pool credential usage: users can access AWS services directly OR through API Gateway, in both cases via an IAM policy applied through the pool")
      ("Full CUP flow example (Express app): (1) sign-up endpoint validates input then registers the user via the AWS SDK against Cognito; (2) sign-in endpoint calls Cognito to authenticate and receives a JWT access+refresh token pair, returned to the client; (3) client sends the access token on every request; server verifies it against Cognito's JWT-verification endpoint before allowing access")
    ("STS &amp; Cross-Account Access")
      ("STS (Security Token Service): grants limited, TEMPORARY access to AWS resources (durations from 15 minutes up to 1 hour)")
      ("'aws sts assume-role': temporarily assumes an IAM role for 15min-1hr, e.g. handing a role's access to another account/user for a short window")
      ("Cross-account access setup: (1) in the resource's account, create a resource-based policy granting the other account's users permission; (2) in the resource's account, create an IAM role with access to the resource that trusts (allows assume by) the other account; (3) the other account's user calls STS AssumeRole against that role to get temporary credentials")
      ("Preferred over creating duplicate IAM users per account: cross-account access avoids needing separate IAM users in every account and avoids users having to sign out/in between accounts")
    ("IAM Policy Evaluation")
      ("Evaluation logic: start at DENY → check for an explicit DENY (if found, final = DENY) → else check for an ALLOW (if found, final = ALLOW) → else (no explicit ALLOW or DENY) final = DENY")
      ("Dynamic per-user policy: instead of one policy per user/folder (e.g. /home/george, /home/sarah), use the policy variable '${aws:username}' in a single policy to scope each user to their own path automatically")
      ("Three IAM policy types: AWS Managed (AWS-authored, per-service, cover general operations), Customer Managed (your own, often composed from multiple AWS-managed policies for a specific combined need), Inline (attached directly to one user, authorizing one specific operation)")
      ("'iam:PassRole' is required to hand a role to a service; 'iam:GetRole' is required to view a role being passed")
      ("Testing permissions without side effects: the CLI '--dry-run' flag validates whether an operation WOULD be allowed, without actually performing it")
      ("IAM User vs IAM Role: a User is tied long-term to one identity with long-term credentials (access keys/password); a Role is ASSUMED (by a user or a service) and grants only temporary credentials for a requested duration")
      ("A Role's two policy types: Trust Policy / Assume-Role Policy (defines WHO/WHAT can assume the role — attached directly at role creation, e.g. 'allow any Lambda to assume this') vs Permission Policy (defines WHAT the role can DO once assumed — attached separately, e.g. policy document → IAM policy → policy attachment to the role)")
    ("Directory Services")
      ("Microsoft Active Directory: a database of user accounts/computers/devices giving centralized security management — one user account usable across many machines")
```
