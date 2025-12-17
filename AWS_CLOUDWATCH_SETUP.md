# AWS EC2 CloudWatch Logging Setup Guide

This guide explains how to configure your EC2 instance to send Docker container logs to AWS CloudWatch.

## Prerequisites

- EC2 instance running Ubuntu/Amazon Linux
- Docker and Docker Compose installed
- IAM role attached to EC2 instance with CloudWatch permissions

## Step 1: Create IAM Role with CloudWatch Permissions

### Option A: Using AWS Console

1. Go to IAM Dashboard → Roles
2. Click "Create role"
3. Choose "AWS service" → "EC2"
4. Click "Next: Permissions"
5. Search and select `CloudWatchLogsFullAccess` policy
   - Or create a custom policy (see below)
6. Give it a name: `EC2-CloudWatch-Logs-Role`
7. Create the role

### Option B: Custom IAM Policy (Recommended)

Create policy with minimal permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents",
        "logs:DescribeLogStreams"
      ],
      "Resource": "arn:aws:logs:*:*:log-group:/aws/ec2/nextjs-cognito-*"
    }
  ]
}
```

## Step 2: Attach IAM Role to EC2 Instance

1. Go to EC2 Dashboard → Instances
2. Select your instance
3. Instance State → Security → Modify IAM Role
4. Select `EC2-CloudWatch-Logs-Role`
5. Click "Update IAM role"

## Step 3: Install CloudWatch Logs Agent (Optional but Recommended)

For host-level metrics and logs:

```bash
# For Amazon Linux 2 / Ubuntu
sudo apt-get update
sudo apt-get install amazon-cloudwatch-agent -y

# Or for Amazon Linux
sudo yum install amazon-cloudwatch-agent -y
```

## Step 4: Create CloudWatch Log Groups

```bash
# Create log groups
aws logs create-log-group --log-group-name /aws/ec2/nextjs-better-auth-cognito-app --region us-west-2
aws logs create-log-group --log-group-name /aws/ec2/nextjs-better-auth-cognito-mongodb --region us-west-2

# Set retention policy (optional - keep logs for 7 days)
aws logs put-retention-policy \
  --log-group-name /aws/ec2/nextjs-better-auth-cognito-app \
  --retention-in-days 7 \
  --region us-west-2

aws logs put-retention-policy \
  --log-group-name /aws/ec2/nextjs-better-auth-cognito-mongodb \
  --retention-in-days 7 \
  --region us-west-2
```

Or use Terraform/CloudFormation for IaC approach.

## Step 5: Start Docker Services

```bash
# Navigate to project directory
cd /path/to/nextjs-better-auth-cognito-authentication-draft

# Set AWS region
export AWS_REGION=us-west-2

# Start services
docker-compose -f docker-compose-production.yml --env-file .env.production up -d

# Verify services are running
docker-compose -f docker-compose-production.yml ps
```

## Step 6: Verify Logs in CloudWatch

### Via AWS Console

1. Go to CloudWatch → Log Groups
2. You should see:
   - `/aws/ec2/nextjs-better-auth-cognito-app`
   - `/aws/ec2/nextjs-better-auth-cognito-mongodb`
3. Click on each group to view streams
4. View log events in real-time

### Via AWS CLI

```bash
# View recent logs for app
aws logs tail /aws/ec2/nextjs-better-auth-cognito-app --follow --region us-west-2

# View recent logs for MongoDB
aws logs tail /aws/ec2/nextjs-better-auth-cognito-mongodb --follow --region us-west-2

# View logs with filtering
aws logs tail /aws/ec2/nextjs-better-auth-cognito-app --follow --filter-pattern "ERROR" --region us-west-2
```

## Log Group Configuration

Your docker-compose-production.yml is configured with:

```yaml
logging:
  driver: awslogs
  options:
    awslogs-group: /aws/ec2/nextjs-cognito-app # Log group name
    awslogs-region: ${AWS_REGION:-us-west-2} # AWS region
    awslogs-stream-prefix: app # Stream prefix
```

This creates log streams like:

- `/aws/ec2/nextjs-cognito-app/app/container_id`
- `/aws/ec2/nextjs-cognito-mongodb/mongodb/container_id`

## CloudWatch Insights Queries

Query logs with CloudWatch Logs Insights:

### View Errors

```
fields @timestamp, @message
| filter @message like /ERROR|error|Exception/
| sort @timestamp desc
| limit 100
```

### View Application Startup

```
fields @timestamp, @message
| filter @message like /started|listening|running/
| sort @timestamp desc
| limit 50
```

### View MongoDB Connections

```
fields @timestamp, @message
| filter @message like /connection|connected/
| stats count() by bin(5m)
```

### Count Logs by Level

```
fields @message
| stats count() as total
| sort total desc
```

### View Response Times (if logged)

```
fields @timestamp, @message
| filter @message like /duration|response_time/
| stats avg(duration), max(duration) by bin(5m)
```

## Set Up CloudWatch Alarms

### Create Alarm for Errors

```bash
aws cloudwatch put-metric-alarm \
  --alarm-name nextjs-app-errors \
  --alarm-description "Alert when app logs errors" \
  --metric-name AWS/Logs \
  --namespace CloudWatchLogs \
  --statistic Sum \
  --period 300 \
  --threshold 10 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --alarm-actions arn:aws:sns:us-west-2:ACCOUNT_ID:YourSNSTopic
```

### Create Metric Filter for Errors

```bash
aws logs put-metric-filter \
  --log-group-name /aws/ec2/nextjs-cognito-app \
  --filter-name ErrorCount \
  --filter-pattern "[ERROR]" \
  --metric-transformations metricName=ErrorCount,metricNamespace=NextjsCognitoApp,metricValue=1 \
  --region us-west-2
```

## Troubleshooting

### Logs Not Appearing in CloudWatch

1. **Verify IAM role has permissions:**

   ```bash
   aws sts get-caller-identity
   ```

2. **Check EC2 instance role:**

   ```bash
   curl http://169.254.169.254/latest/meta-data/iam/security-credentials/
   ```

3. **View container logs directly:**

   ```bash
   docker-compose -f docker-compose-production.yml logs -f app
   docker-compose -f docker-compose-production.yml logs -f mongodb
   ```

4. **Check Docker daemon logs:**

   ```bash
   sudo journalctl -u docker -f
   ```

5. **Test CloudWatch connectivity from EC2:**
   ```bash
   aws logs describe-log-groups --region us-west-2
   ```

### Permission Denied Errors

Add this policy to IAM role:

```json
{
  "Effect": "Allow",
  "Action": [
    "logs:CreateLogGroup",
    "logs:CreateLogStream",
    "logs:PutLogEvents"
  ],
  "Resource": "arn:aws:logs:*:*:*"
}
```

### High CloudWatch Costs

To reduce CloudWatch costs:

1. **Set retention policy:**

   ```bash
   aws logs put-retention-policy \
     --log-group-name /aws/ec2/nextjs-cognito-app \
     --retention-in-days 3 \
     --region us-west-2
   ```

2. **Filter logs to reduce volume:**

   ```yaml
   logging:
     driver: awslogs
     options:
       awslogs-group: /aws/ec2/nextjs-cognito-app
       awslogs-region: us-west-2
       awslogs-stream-prefix: app
       awslogs-multiline-pattern: '^\[' # Only multiline logs
   ```

3. **Use log sampling:**
   Consider sampling logs in your application code for high-volume services

## Cost Estimation

CloudWatch Logs pricing (as of 2025):

- **Ingestion**: $0.50 per GB of logs
- **Storage**: $0.03 per GB per month

Example monthly cost for 100MB/day:

```
Ingestion: 3 GB/month × $0.50 = $1.50
Storage:   3 GB × 7 days retention × $0.03 = $0.63
Total: ~$2.13/month
```

## Useful CloudWatch Commands

### List log groups

```bash
aws logs describe-log-groups --region us-west-2
```

### List log streams

```bash
aws logs describe-log-streams \
  --log-group-name /aws/ec2/nextjs-cognito-app \
  --region us-west-2
```

### Get log events

```bash
aws logs get-log-events \
  --log-group-name /aws/ec2/nextjs-cognito-app \
  --log-stream-name 'app/container-id' \
  --region us-west-2
```

### Delete log group

```bash
aws logs delete-log-group \
  --log-group-name /aws/ec2/nextjs-cognito-app \
  --region us-west-2
```

## Next Steps

1. ✅ Configure IAM role with CloudWatch permissions
2. ✅ Create log groups in CloudWatch
3. ✅ Deploy services with docker-compose-production.yml
4. ✅ Verify logs appear in CloudWatch console
5. ✅ Set up CloudWatch Insights queries for monitoring
6. ✅ Create alarms for critical events
7. ✅ Configure log retention policies

## Additional Resources

- [AWS CloudWatch Logs Documentation](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/)
- [Docker CloudWatch Logging Driver](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/DockerLogDriver.html)
- [CloudWatch Insights Query Syntax](https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CWL_QuerySyntax.html)
- [EC2 IAM Roles](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html)
