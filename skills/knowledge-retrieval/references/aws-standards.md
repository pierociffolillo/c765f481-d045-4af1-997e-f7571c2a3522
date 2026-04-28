# AWS Organisational Standards
Tags: aws, vpc, iam, landing-zone, tagging, policy

## VPC Design
- All VPCs must use /16 CIDR blocks.
- Public subnets: /24. Private subnets: /22.
- No direct internet access from private subnets without NAT Gateway and approval.
- VPC Flow Logs must be enabled in all environments.

## IAM Policy
- Least-privilege required on all roles and policies.
- No wildcard (*) actions permitted in production accounts.
- Cross-account roles require explicit SCP (Service Control Policy) approval.
- All human access must use IAM Identity Center (SSO). No long-lived access keys.

## Tagging Policy
Required tags on all AWS resources:
  - Environment: dev | staging | prod
  - CostCenter: <team-code>
  - Owner: <team-name>
  - ManagedBy: terraform | cdk | console (console requires justification ticket)

## Security
- CloudTrail must be enabled in all accounts and regions.
- GuardDuty must be active in production and staging.
- S3 buckets must have public access blocked by default.
- Secrets must be stored in AWS Secrets Manager, never in environment variables or code.
