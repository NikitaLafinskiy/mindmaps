locals {
  name = "mindmaps"
  tags = {
    Project   = "mindmaps"
    ManagedBy = "terraform"
  }
}

# The site's domain - registered via Route53 Domains, brought under
# management here. Note this module ADOPTS an existing registration
# (aws_route53domains_registered_domain); it cannot create one, so the
# domain must already be registered before the first apply.
module "domain" {
  source = "./modules/route53"

  domain_name = var.domain_name
  tags        = local.tags

  providers = {
    aws.us_east_1 = aws.us_east_1
  }
}

# Holds the built static site. Not public itself - kept at the module's
# secure defaults (is_public = false, public access block fully on) since
# CloudFront's Origin Access Control below is the only intended read path.
# A public bucket policy alongside OAC would let anyone bypass CloudFront
# entirely via the bucket's own endpoint.
module "client_artifacts_bucket" {
  source = "./modules/s3"

  name               = "${local.name}-client-artifacts"
  versioning_enabled = true
  tags               = local.tags
}

# CloudFront needs its certificate in us-east-1 regardless of var.aws_region.
# Covers the apex and www so both resolve to the same distribution.
module "client_certificate" {
  source = "./modules/acm"

  domain_name               = var.domain_name
  subject_alternative_names = ["www.${var.domain_name}"]
  zone_id                   = module.domain.zone_id
  tags                      = local.tags

  providers = {
    aws.us_east_1 = aws.us_east_1
  }
}

module "cloudfront" {
  source = "./modules/cloudfront"

  origin_domain_name = module.client_artifacts_bucket.regional_domain_name
  origin_id          = "${local.name}-s3-origin"

  comment             = "Mindmaps static site"
  default_root_object = "index.html"

  enable_origin_access_control = true
  origin_access_control_type   = "s3"

  aliases             = [var.domain_name, "www.${var.domain_name}"]
  acm_certificate_arn = module.client_certificate.certificate_arn

  # The module's default is "allow-all", which would serve the site over
  # plaintext HTTP to anyone who typed the bare domain - no reason to offer
  # that when a valid cert is attached.
  viewer_protocol_policy = "redirect-to-https"

  # Per-mindmap routes (e.g. /m/core-swe) have no matching S3 key, so
  # OAC-fetched requests for them come back 403/404 from the origin -
  # rewrite both to index.html so the client-side router can take over.
  custom_error_responses = [
    { error_code = 403, response_code = 200, response_page_path = "/index.html" },
    { error_code = 404, response_code = 200, response_page_path = "/index.html" },
  ]

  tags = local.tags
}

# Scopes bucket access to just this CloudFront distribution via OAC,
# rather than the generic modules/s3 public-bucket path.
#
# Deliberately GetObject only: the habit-tracker original this was adapted
# from also granted PutObject, but CloudFront is a read-only cache and
# never writes back to its origin. CI pushes builds with its own IAM
# credentials, not through CloudFront, so dropping PutObject costs nothing
# and keeps a compromised distribution from overwriting the site.
data "aws_iam_policy_document" "client_artifacts_cloudfront_access" {
  statement {
    effect = "Allow"

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    actions = ["s3:GetObject"]

    resources = [
      "${module.client_artifacts_bucket.arn}/*",
    ]

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [module.cloudfront.distribution_arn]
    }
  }
}

resource "aws_s3_bucket_policy" "client_artifacts_cloudfront_access" {
  bucket = module.client_artifacts_bucket.id
  policy = data.aws_iam_policy_document.client_artifacts_cloudfront_access.json
}

# Apex -> CloudFront.
resource "aws_route53_record" "apex" {
  zone_id = module.domain.zone_id
  name    = module.domain.domain_name
  type    = "A"

  alias {
    name                   = module.cloudfront.domain_name
    zone_id                = module.cloudfront.hosted_zone_id
    evaluate_target_health = false
  }
}

# www -> the same distribution (it's in aliases and on the cert, so it
# serves directly rather than redirecting).
resource "aws_route53_record" "www" {
  zone_id = module.domain.zone_id
  name    = "www.${module.domain.domain_name}"
  type    = "A"

  alias {
    name                   = module.cloudfront.domain_name
    zone_id                = module.cloudfront.hosted_zone_id
    evaluate_target_health = false
  }
}
