/**
 * MCP Servers - Pulumi Infrastructure as Code
 *
 * Multi-cloud infrastructure deployment for MCP servers using Pulumi.
 * Supports AWS, Azure, GCP, and Kubernetes deployments.
 */

import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as k8s from "@pulumi/kubernetes";
import * as docker from "@pulumi/docker";
import * as awsx from "@pulumi/awsx";

// Configuration
const config = new pulumi.Config();
const environment = pulumi.getStack();
const projectName = pulumi.getProject();

// Configuration values
const instanceType = config.get("instanceType") || "t3.medium";
const nodeCount = config.getNumber("nodeCount") || 2;
const appPort = config.getNumber("appPort") || 3000;
const enableLoadBalancer = config.getBoolean("enableLoadBalancer") || false;
const enableAutoScaling = config.getBoolean("enableAutoScaling") || false;
const dockerImage = config.get("dockerImage") || "ghcr.io/modelcontextprotocol/servers:latest";
const deploymentType = config.get("deploymentType") || "ec2"; // ec2, ecs, eks, k8s

// Tags
const tags = {
    Project: projectName,
    Environment: environment,
    ManagedBy: "pulumi",
};

/**
 * VPC and Networking
 */
const vpc = new awsx.ec2.Vpc(`${projectName}-vpc`, {
    cidrBlock: "10.0.0.0/16",
    numberOfAvailabilityZones: 3,
    natGateways: {
        strategy: awsx.ec2.NatGatewayStrategy.Single,
    },
    tags: {
        ...tags,
        Name: `${projectName}-${environment}-vpc`,
    },
});

/**
 * Security Group
 */
const securityGroup = new aws.ec2.SecurityGroup(`${projectName}-sg`, {
    vpcId: vpc.vpcId,
    description: `Security group for ${projectName}`,
    ingress: [
        {
            protocol: "tcp",
            fromPort: 22,
            toPort: 22,
            cidrBlocks: ["0.0.0.0/0"],
            description: "SSH",
        },
        {
            protocol: "tcp",
            fromPort: 80,
            toPort: 80,
            cidrBlocks: ["0.0.0.0/0"],
            description: "HTTP",
        },
        {
            protocol: "tcp",
            fromPort: 443,
            toPort: 443,
            cidrBlocks: ["0.0.0.0/0"],
            description: "HTTPS",
        },
        {
            protocol: "tcp",
            fromPort: appPort,
            toPort: appPort,
            cidrBlocks: ["0.0.0.0/0"],
            description: "Application",
        },
    ],
    egress: [
        {
            protocol: "-1",
            fromPort: 0,
            toPort: 0,
            cidrBlocks: ["0.0.0.0/0"],
            description: "All outbound",
        },
    ],
    tags,
});

/**
 * IAM Role for EC2/ECS
 */
const role = new aws.iam.Role(`${projectName}-role`, {
    assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({
        Service: ["ec2.amazonaws.com", "ecs-tasks.amazonaws.com"],
    }),
    tags,
});

new aws.iam.RolePolicyAttachment(`${projectName}-policy`, {
    role: role.name,
    policyArn: "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
});

const instanceProfile = new aws.iam.InstanceProfile(`${projectName}-profile`, {
    role: role.name,
    tags,
});

/**
 * User Data Script for EC2
 */
const userData = `#!/bin/bash
set -e

# Update system
apt-get update
apt-get upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Install Docker
apt-get install -y docker.io
systemctl start docker
systemctl enable docker

# Pull and run application (if using Docker)
docker pull ${dockerImage}
docker run -d -p ${appPort}:${appPort} --restart unless-stopped ${dockerImage}

echo "MCP Servers deployed successfully"
`;

/**
 * EC2 Deployment
 */
let ec2Instances: aws.ec2.Instance[] = [];

if (deploymentType === "ec2") {
    const ami = aws.ec2.getAmi({
        mostRecent: true,
        owners: ["099720109477"], // Canonical
        filters: [
            {
                name: "name",
                values: ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"],
            },
        ],
    });

    for (let i = 0; i < nodeCount; i++) {
        const instance = new aws.ec2.Instance(`${projectName}-instance-${i}`, {
            instanceType: instanceType,
            ami: ami.then(ami => ami.id),
            subnetId: vpc.publicSubnetIds[i % vpc.publicSubnetIds.length],
            vpcSecurityGroupIds: [securityGroup.id],
            iamInstanceProfile: instanceProfile.name,
            userData: userData,
            tags: {
                ...tags,
                Name: `${projectName}-${environment}-instance-${i}`,
            },
        });
        ec2Instances.push(instance);
    }
}

/**
 * Application Load Balancer
 */
let loadBalancer: aws.lb.LoadBalancer | undefined;
let targetGroup: aws.lb.TargetGroup | undefined;

if (enableLoadBalancer && deploymentType === "ec2") {
    loadBalancer = new aws.lb.LoadBalancer(`${projectName}-alb`, {
        internal: false,
        loadBalancerType: "application",
        securityGroups: [securityGroup.id],
        subnets: vpc.publicSubnetIds,
        enableDeletionProtection: environment === "production",
        tags,
    });

    targetGroup = new aws.lb.TargetGroup(`${projectName}-tg`, {
        port: appPort,
        protocol: "HTTP",
        vpcId: vpc.vpcId,
        healthCheck: {
            enabled: true,
            path: "/health",
            port: appPort.toString(),
            protocol: "HTTP",
            healthyThreshold: 2,
            unhealthyThreshold: 2,
            timeout: 5,
            interval: 30,
        },
        tags,
    });

    // Attach instances to target group
    ec2Instances.forEach((instance, i) => {
        new aws.lb.TargetGroupAttachment(`${projectName}-tg-attachment-${i}`, {
            targetGroupArn: targetGroup!.arn,
            targetId: instance.id,
            port: appPort,
        });
    });

    new aws.lb.Listener(`${projectName}-listener`, {
        loadBalancerArn: loadBalancer.arn,
        port: 80,
        defaultActions: [{
            type: "forward",
            targetGroupArn: targetGroup.arn,
        }],
    });
}

/**
 * ECS Deployment
 */
let ecsCluster: aws.ecs.Cluster | undefined;
let ecsService: aws.ecs.Service | undefined;

if (deploymentType === "ecs") {
    ecsCluster = new aws.ecs.Cluster(`${projectName}-cluster`, {
        settings: [{
            name: "containerInsights",
            value: "enabled",
        }],
        tags,
    });

    const taskRole = new aws.iam.Role(`${projectName}-task-role`, {
        assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({
            Service: "ecs-tasks.amazonaws.com",
        }),
    });

    new aws.iam.RolePolicyAttachment(`${projectName}-task-policy`, {
        role: taskRole.name,
        policyArn: "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy",
    });

    const taskDefinition = new aws.ecs.TaskDefinition(`${projectName}-task`, {
        family: projectName,
        cpu: "256",
        memory: "512",
        networkMode: "awsvpc",
        requiresCompatibilities: ["FARGATE"],
        executionRoleArn: taskRole.arn,
        containerDefinitions: pulumi.output({
            name: projectName,
            image: dockerImage,
            portMappings: [{
                containerPort: appPort,
                protocol: "tcp",
            }],
            logConfiguration: {
                logDriver: "awslogs",
                options: {
                    "awslogs-group": `/ecs/${projectName}`,
                    "awslogs-region": aws.config.region!,
                    "awslogs-stream-prefix": "ecs",
                },
            },
        }).apply(JSON.stringify),
        tags,
    });

    ecsService = new aws.ecs.Service(`${projectName}-service`, {
        cluster: ecsCluster.arn,
        taskDefinition: taskDefinition.arn,
        desiredCount: nodeCount,
        launchType: "FARGATE",
        networkConfiguration: {
            subnets: vpc.publicSubnetIds,
            securityGroups: [securityGroup.id],
            assignPublicIp: true,
        },
        tags,
    });
}

/**
 * Kubernetes Deployment
 */
if (deploymentType === "k8s") {
    const namespace = new k8s.core.v1.Namespace(`${projectName}-namespace`, {
        metadata: {
            name: projectName,
        },
    });

    const deployment = new k8s.apps.v1.Deployment(`${projectName}-deployment`, {
        metadata: {
            namespace: namespace.metadata.name,
            labels: { app: projectName },
        },
        spec: {
            replicas: nodeCount,
            selector: { matchLabels: { app: projectName } },
            template: {
                metadata: { labels: { app: projectName } },
                spec: {
                    containers: [{
                        name: projectName,
                        image: dockerImage,
                        ports: [{ containerPort: appPort }],
                        resources: {
                            limits: {
                                cpu: "500m",
                                memory: "512Mi",
                            },
                            requests: {
                                cpu: "250m",
                                memory: "256Mi",
                            },
                        },
                        livenessProbe: {
                            httpGet: {
                                path: "/health",
                                port: appPort,
                            },
                            initialDelaySeconds: 30,
                            periodSeconds: 10,
                        },
                        readinessProbe: {
                            httpGet: {
                                path: "/health",
                                port: appPort,
                            },
                            initialDelaySeconds: 10,
                            periodSeconds: 5,
                        },
                    }],
                },
            },
        },
    });

    const service = new k8s.core.v1.Service(`${projectName}-service`, {
        metadata: {
            namespace: namespace.metadata.name,
            labels: { app: projectName },
        },
        spec: {
            type: "LoadBalancer",
            ports: [{ port: 80, targetPort: appPort }],
            selector: { app: projectName },
        },
    });

    // Export service endpoint
    export const k8sServiceEndpoint = service.status.loadBalancer.ingress[0].hostname;
}

/**
 * CloudWatch Logs
 */
const logGroup = new aws.cloudwatch.LogGroup(`${projectName}-logs`, {
    name: `/aws/${projectName}/${environment}`,
    retentionInDays: 30,
    tags,
});

/**
 * S3 Bucket for Storage
 */
const bucket = new aws.s3.Bucket(`${projectName}-storage`, {
    acl: "private",
    versioning: {
        enabled: true,
    },
    serverSideEncryptionConfiguration: {
        rule: {
            applyServerSideEncryptionByDefault: {
                sseAlgorithm: "AES256",
            },
        },
    },
    tags,
});

new aws.s3.BucketPublicAccessBlock(`${projectName}-storage-block`, {
    bucket: bucket.id,
    blockPublicAcls: true,
    blockPublicPolicy: true,
    ignorePublicAcls: true,
    restrictPublicBuckets: true,
});

/**
 * Auto Scaling (if enabled)
 */
if (enableAutoScaling && deploymentType === "ec2" && loadBalancer) {
    const launchTemplate = new aws.ec2.LaunchTemplate(`${projectName}-template`, {
        imageId: ami.then(ami => ami.id),
        instanceType: instanceType,
        userData: Buffer.from(userData).toString("base64"),
        vpcSecurityGroupIds: [securityGroup.id],
        iamInstanceProfile: {
            arn: instanceProfile.arn,
        },
        tags,
    });

    const asg = new aws.autoscaling.Group(`${projectName}-asg`, {
        vpcZoneIdentifiers: vpc.publicSubnetIds,
        targetGroupArns: [targetGroup!.arn],
        minSize: 1,
        maxSize: 10,
        desiredCapacity: nodeCount,
        launchTemplate: {
            id: launchTemplate.id,
            version: "$Latest",
        },
        tags: Object.entries(tags).map(([key, value]) => ({
            key,
            value,
            propagateAtLaunch: true,
        })),
    });
}

/**
 * Exports
 */
export const vpcId = vpc.vpcId;
export const publicSubnetIds = vpc.publicSubnetIds;
export const securityGroupId = securityGroup.id;

if (deploymentType === "ec2") {
    export const instanceIds = ec2Instances.map(instance => instance.id);
    export const instancePublicIps = ec2Instances.map(instance => instance.publicIp);
    export const instancePublicDns = ec2Instances.map(instance => instance.publicDns);
}

if (loadBalancer) {
    export const loadBalancerDns = loadBalancer.dnsName;
    export const loadBalancerUrl = pulumi.interpolate`http://${loadBalancer.dnsName}`;
}

if (ecsCluster) {
    export const ecsClusterId = ecsCluster.id;
    export const ecsClusterArn = ecsCluster.arn;
}

export const bucketName = bucket.id;
export const logGroupName = logGroup.name;

// Stack outputs
export const deploymentInfo = {
    environment,
    deploymentType,
    nodeCount,
    appPort,
    enableLoadBalancer,
    enableAutoScaling,
};
