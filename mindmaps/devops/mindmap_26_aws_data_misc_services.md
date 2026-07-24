# AWS: Data &amp; Misc Services Mindmap

```mermaid
mindmap
  root(("AWS: Data &amp; Misc Services"))
    ("Search &amp; Analytics")
      ("Amazon OpenSearch: successor/rename of Amazon ElasticSearch — fast full-text/partial-match search on ANY attribute (vs. DynamoDB, which is fast only by primary key)")
      ("Common DynamoDB + OpenSearch pairing: DynamoDB Streams → Lambda → index into OpenSearch, so you can search by any field then fetch full records back from DynamoDB")
      ("Amazon Athena: serverless SQL analysis directly over data stored in S3 (e.g. querying a CSV/JSON file) — no data loading/ETL required")
      ("Apache Kafka: an alternative to Kinesis Data Streams for real-time data streaming; Amazon MSK (Managed Streaming for Kafka) is AWS's managed Kafka offering")
    ("Certificates &amp; Compliance")
      ("ACM (AWS Certificate Manager): provisions/manages SSL/TLS certificates; only integrates with ELB, CloudFront, and API Gateway")
      ("ACM setup flow: request/validate the cert (validate domain ownership via a Route53 record) → attach it to a 443 listener on the service (e.g. an ALB listener rule) → point Route53 at the domain (schema-less, no 'http(s)://' prefix, same as any CNAME target)")
      ("Unsupported-region certificates: ACM doesn't cover every region — fall back to storing a certificate (from an external provider) in IAM instead; IAM certs work in any region but can't auto-renew and can't be an uploaded ACM cert")
      ("Amazon Macie: see KMS/Secrets notes — ML-based PII discovery")
      ("CloudWatch Evidently: ships a code path to only a percentage of users for A/B testing / feature experimentation")
      ("SES (Simple Email Service): AWS's service for sending emails")
```
