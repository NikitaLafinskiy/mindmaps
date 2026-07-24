output "client_artifacts_bucket" {
  description = "Name of the S3 bucket holding the built static site - set as the CLIENT_WEB_S3_BUCKET repo variable"
  value       = module.client_artifacts_bucket.name
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID - set as the CLOUDFRONT_DISTRIBUTION_ID repo variable so deploys can invalidate the cache"
  value       = module.cloudfront.distribution_id
}

output "cloudfront_domain_name" {
  description = "CloudFront's own domain, useful for testing before DNS propagates"
  value       = module.cloudfront.domain_name
}

output "site_url" {
  description = "Public URL of the site"
  value       = "https://${var.domain_name}"
}

output "domain_zone_id" {
  description = "Route53 hosted zone ID for the site's domain"
  value       = module.domain.zone_id
}
