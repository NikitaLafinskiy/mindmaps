# where is my mind

Mindmaps distilled from years of Anki notes, served as a static site at
**https://where-is-my-mind.click**.

```
mindmaps/<domain>/mindmap.md   source of truth (merged Mermaid mindmap)
site/build.py                  mindmap.md -> JSON + static site
site/src/                      the site itself (no framework, no build deps)
modules/                       reusable Terraform modules
main.tf                        S3 + CloudFront + ACM + Route53 wiring
```

## Adding a mindmap

1. Create `mindmaps/<slug>/mindmap.md` containing one Mermaid `mindmap`
   block (the same format the existing domains use).
2. Optionally add a display name to `TITLES` and a position in `ORDER` in
   `site/build.py` — without them the slug is title-cased and sorted last.
3. Commit to `main`.

The **Deploy site** workflow builds, syncs to S3 and invalidates CloudFront
automatically. Nothing enumerates the domains by hand, so no other file
needs touching.

> The accent palette has 8 validated slots. A 9th mindmap reuses the last
> colour and the build prints a warning — add a new hue to `ACCENTS` in
> `site/build.py` and re-run the dataviz palette validator against the
> `#0b0b0c` surface before relying on it.

## Local development

```bash
python3 site/build.py          # -> site/dist
cd site/dist && python3 -m http.server 8000
```

Deep links like `/m/core-swe` will 404 under `http.server`; in production
CloudFront rewrites 403/404 to `/index.html`, which is what makes the
client-side router work.

## Infrastructure

| Piece | What it does |
|---|---|
| `modules/s3` | Private bucket for the built site (no public policy — OAC only) |
| `modules/cloudfront` | CDN, OAC to the bucket, 403/404 → `/index.html` |
| `modules/acm` | TLS cert in us-east-1 covering apex + `www` |
| `modules/route53` | Adopts the registered domain, exposes its zone |

`modules/api-gateway`, `lambda`, `dynamodb`, `sns`, `ses` and friends are
unused today and kept for the planned backend/auth work.

### State

Remote state lives in `mindmaps-tfstate` / `mindmaps-tflock` (eu-central-1),
created out-of-band because a backend has to exist before Terraform can use
it. `bootstrap/` still describes **habit-tracker's** state resources — it is
not this project's and shouldn't be applied from here.

### First-time setup

The domain must be **registered before the first apply** —
`aws_route53domains_registered_domain` adopts an existing registration and
cannot create one.

```bash
terraform init
terraform plan
terraform apply
```

Then set these repo variables from the outputs, so deploys can find the
bucket and invalidate the CDN:

| Variable | From |
|---|---|
| `AWS_REGION` | `eu-central-1` |
| `CLIENT_WEB_S3_BUCKET` | `terraform output -raw client_artifacts_bucket` |
| `CLOUDFRONT_DISTRIBUTION_ID` | `terraform output -raw cloudfront_distribution_id` |

and repo secrets `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`.

## Workflows

| Workflow | Trigger | Does |
|---|---|---|
| Site CI | PR touching `mindmaps/**` or `site/**` | Builds and validates the tree shape |
| Deploy site | push to `main` (same paths) | Builds, syncs to S3, invalidates CloudFront |
| Terraform plan/apply | PR plans; **apply needs a manual dispatch on `main`** | Infrastructure |

## Security note

`bootstrap/terraform.tfvars` contains plaintext AWS credentials copied in
from the habit-tracker repo. It is gitignored, but **that key should be
rotated** — treat it as exposed.
