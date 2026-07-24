terraform {
  # Mindmaps gets its own state bucket/lock table rather than sharing
  # habit-tracker's - the two projects are independent, and tearing one
  # down shouldn't put the other's state at risk. Both were created
  # out-of-band (the usual bootstrap chicken-and-egg: the backend has to
  # exist before Terraform can use it), with versioning, AES256 and full
  # public-access-block applied. bootstrap/ is left pointing at
  # habit-tracker's, since its state file describes those resources.
  #
  # Hardcoded so `terraform init` needs no -backend-config flags.
  backend "s3" {
    bucket         = "mindmaps-tfstate"
    key            = "iac/terraform.tfstate"
    region         = "eu-central-1"
    dynamodb_table = "mindmaps-tflock"
  }
}
