#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import {
  EC2Client,
  DescribeInstancesCommand,
  RunInstancesCommand,
  TerminateInstancesCommand,
} from "@aws-sdk/client-ec2";
import {
  ECSClient,
  ListClustersCommand,
  ListServicesCommand,
  UpdateServiceCommand,
} from "@aws-sdk/client-ecs";
import {
  S3Client,
  PutObjectCommand,
  ListBucketsCommand,
} from "@aws-sdk/client-s3";
import {
  LambdaClient,
  ListFunctionsCommand,
  UpdateFunctionCodeCommand,
} from "@aws-sdk/client-lambda";
import {
  KubeConfig,
  CoreV1Api,
  AppsV1Api,
  BatchV1Api,
} from "@kubernetes/client-node";
import axios from "axios";
import * as YAML from "yaml";
import dotenv from "dotenv";
import { readFileSync } from "fs";

dotenv.config();

// Type definitions
interface DeploymentStatus {
  id: string;
  status: "pending" | "deploying" | "success" | "failed" | "rolling_back";
  provider: "aws" | "gcp" | "azure" | "kubernetes";
  service: string;
  message: string;
  timestamp: string;
  details?: any;
}

interface CloudResource {
  id: string;
  name: string;
  type: string;
  status: string;
  region?: string;
  metadata: Record<string, any>;
}

// AWS Integration
class AWSDeployer {
  private ec2Client: EC2Client;
  private ecsClient: ECSClient;
  private s3Client: S3Client;
  private lambdaClient: LambdaClient;

  constructor(region: string = "us-east-1") {
    const config = { region };
    this.ec2Client = new EC2Client(config);
    this.ecsClient = new ECSClient(config);
    this.s3Client = new S3Client(config);
    this.lambdaClient = new LambdaClient(config);
  }

  async listEC2Instances(): Promise<CloudResource[]> {
    const command = new DescribeInstancesCommand({});
    const response = await this.ec2Client.send(command);

    const instances: CloudResource[] = [];
    response.Reservations?.forEach((reservation) => {
      reservation.Instances?.forEach((instance) => {
        instances.push({
          id: instance.InstanceId || "",
          name:
            instance.Tags?.find((tag) => tag.Key === "Name")?.Value ||
            instance.InstanceId ||
            "",
          type: "EC2 Instance",
          status: instance.State?.Name || "unknown",
          region: instance.Placement?.AvailabilityZone,
          metadata: {
            instanceType: instance.InstanceType,
            publicIp: instance.PublicIpAddress,
            privateIp: instance.PrivateIpAddress,
            launchTime: instance.LaunchTime,
          },
        });
      });
    });

    return instances;
  }

  async deployEC2Instance(
    imageId: string,
    instanceType: string,
    keyName?: string
  ): Promise<DeploymentStatus> {
    try {
      const command = new RunInstancesCommand({
        ImageId: imageId,
        InstanceType: instanceType as any,
        MinCount: 1,
        MaxCount: 1,
        KeyName: keyName,
      });

      const response = await this.ec2Client.send(command);
      const instanceId = response.Instances?.[0]?.InstanceId;

      return {
        id: instanceId || "",
        status: "success",
        provider: "aws",
        service: "EC2",
        message: `EC2 instance ${instanceId} launched successfully`,
        timestamp: new Date().toISOString(),
        details: response.Instances?.[0],
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "aws",
        service: "EC2",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  async listECSClusters(): Promise<CloudResource[]> {
    const command = new ListClustersCommand({});
    const response = await this.ecsClient.send(command);

    return (
      response.clusterArns?.map((arn) => ({
        id: arn,
        name: arn.split("/").pop() || arn,
        type: "ECS Cluster",
        status: "active",
        metadata: { arn },
      })) || []
    );
  }

  async updateECSService(
    cluster: string,
    service: string,
    forceNewDeployment: boolean = true
  ): Promise<DeploymentStatus> {
    try {
      const command = new UpdateServiceCommand({
        cluster,
        service,
        forceNewDeployment,
      });

      const response = await this.ecsClient.send(command);

      return {
        id: response.service?.serviceArn || "",
        status: "success",
        provider: "aws",
        service: "ECS",
        message: `ECS service ${service} updated successfully`,
        timestamp: new Date().toISOString(),
        details: response.service,
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "aws",
        service: "ECS",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  async uploadToS3(
    bucket: string,
    key: string,
    body: Buffer | string
  ): Promise<DeploymentStatus> {
    try {
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
      });

      await this.s3Client.send(command);

      return {
        id: key,
        status: "success",
        provider: "aws",
        service: "S3",
        message: `File uploaded to s3://${bucket}/${key}`,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "aws",
        service: "S3",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  async listLambdaFunctions(): Promise<CloudResource[]> {
    const command = new ListFunctionsCommand({});
    const response = await this.lambdaClient.send(command);

    return (
      response.Functions?.map((fn) => ({
        id: fn.FunctionArn || "",
        name: fn.FunctionName || "",
        type: "Lambda Function",
        status: fn.State || "unknown",
        metadata: {
          runtime: fn.Runtime,
          handler: fn.Handler,
          memorySize: fn.MemorySize,
          timeout: fn.Timeout,
          lastModified: fn.LastModified,
        },
      })) || []
    );
  }

  async updateLambdaFunction(
    functionName: string,
    zipFile: Buffer
  ): Promise<DeploymentStatus> {
    try {
      const command = new UpdateFunctionCodeCommand({
        FunctionName: functionName,
        ZipFile: zipFile,
      });

      const response = await this.lambdaClient.send(command);

      return {
        id: response.FunctionArn || "",
        status: "success",
        provider: "aws",
        service: "Lambda",
        message: `Lambda function ${functionName} updated successfully`,
        timestamp: new Date().toISOString(),
        details: response,
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "aws",
        service: "Lambda",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }
}

// Kubernetes Integration
class KubernetesDeployer {
  private kc: KubeConfig;
  private coreApi: CoreV1Api;
  private appsApi: AppsV1Api;
  private batchApi: BatchV1Api;

  constructor(kubeconfigPath?: string) {
    this.kc = new KubeConfig();

    if (kubeconfigPath) {
      this.kc.loadFromFile(kubeconfigPath);
    } else {
      this.kc.loadFromDefault();
    }

    this.coreApi = this.kc.makeApiClient(CoreV1Api);
    this.appsApi = this.kc.makeApiClient(AppsV1Api);
    this.batchApi = this.kc.makeApiClient(BatchV1Api);
  }

  async listPods(namespace: string = "default"): Promise<CloudResource[]> {
    const response = await this.coreApi.listNamespacedPod(namespace);

    return response.body.items.map((pod) => ({
      id: pod.metadata?.uid || "",
      name: pod.metadata?.name || "",
      type: "Pod",
      status: pod.status?.phase || "unknown",
      metadata: {
        namespace: pod.metadata?.namespace,
        labels: pod.metadata?.labels,
        creationTimestamp: pod.metadata?.creationTimestamp,
        containers: pod.spec?.containers.map((c) => c.name),
      },
    }));
  }

  async listDeployments(namespace: string = "default"): Promise<CloudResource[]> {
    const response = await this.appsApi.listNamespacedDeployment(namespace);

    return response.body.items.map((deployment) => ({
      id: deployment.metadata?.uid || "",
      name: deployment.metadata?.name || "",
      type: "Deployment",
      status: `${deployment.status?.availableReplicas || 0}/${
        deployment.status?.replicas || 0
      } ready`,
      metadata: {
        namespace: deployment.metadata?.namespace,
        labels: deployment.metadata?.labels,
        replicas: deployment.spec?.replicas,
        strategy: deployment.spec?.strategy?.type,
      },
    }));
  }

  async deployFromManifest(
    manifestPath: string,
    namespace: string = "default"
  ): Promise<DeploymentStatus> {
    try {
      const manifestContent = readFileSync(manifestPath, "utf-8");
      const manifest = YAML.parse(manifestContent);

      const kind = manifest.kind;
      const name = manifest.metadata?.name;

      switch (kind) {
        case "Deployment":
          await this.appsApi.createNamespacedDeployment(namespace, manifest);
          break;
        case "Service":
          await this.coreApi.createNamespacedService(namespace, manifest);
          break;
        case "Pod":
          await this.coreApi.createNamespacedPod(namespace, manifest);
          break;
        case "Job":
          await this.batchApi.createNamespacedJob(namespace, manifest);
          break;
        default:
          throw new Error(`Unsupported resource kind: ${kind}`);
      }

      return {
        id: name,
        status: "success",
        provider: "kubernetes",
        service: kind,
        message: `${kind} ${name} deployed successfully to namespace ${namespace}`,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "kubernetes",
        service: "K8s",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  async updateDeployment(
    name: string,
    namespace: string,
    image: string
  ): Promise<DeploymentStatus> {
    try {
      const deployment = await this.appsApi.readNamespacedDeployment(
        name,
        namespace
      );

      if (deployment.body.spec?.template.spec?.containers) {
        deployment.body.spec.template.spec.containers[0].image = image;
      }

      await this.appsApi.patchNamespacedDeployment(
        name,
        namespace,
        deployment.body,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        { headers: { "Content-Type": "application/strategic-merge-patch+json" } }
      );

      return {
        id: name,
        status: "success",
        provider: "kubernetes",
        service: "Deployment",
        message: `Deployment ${name} updated with image ${image}`,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "kubernetes",
        service: "Deployment",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  async scaleDeployment(
    name: string,
    namespace: string,
    replicas: number
  ): Promise<DeploymentStatus> {
    try {
      const deployment = await this.appsApi.readNamespacedDeployment(
        name,
        namespace
      );

      if (deployment.body.spec) {
        deployment.body.spec.replicas = replicas;
      }

      await this.appsApi.patchNamespacedDeployment(
        name,
        namespace,
        deployment.body,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        { headers: { "Content-Type": "application/strategic-merge-patch+json" } }
      );

      return {
        id: name,
        status: "success",
        provider: "kubernetes",
        service: "Deployment",
        message: `Deployment ${name} scaled to ${replicas} replicas`,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "kubernetes",
        service: "Deployment",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }
}

// CI/CD Integration
class CICDIntegration {
  async triggerGitHubAction(
    owner: string,
    repo: string,
    workflowId: string,
    ref: string = "main"
  ): Promise<DeploymentStatus> {
    try {
      const token = process.env.GITHUB_TOKEN;
      if (!token) {
        throw new Error("GITHUB_TOKEN not configured");
      }

      await axios.post(
        `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowId}/dispatches`,
        { ref },
        {
          headers: {
            Authorization: `token ${token}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );

      return {
        id: workflowId,
        status: "success",
        provider: "aws",
        service: "GitHub Actions",
        message: `Workflow ${workflowId} triggered successfully`,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "aws",
        service: "GitHub Actions",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  async triggerGitLabPipeline(
    projectId: string,
    ref: string = "main"
  ): Promise<DeploymentStatus> {
    try {
      const token = process.env.GITLAB_TOKEN;
      const gitlabUrl = process.env.GITLAB_URL || "https://gitlab.com";

      if (!token) {
        throw new Error("GITLAB_TOKEN not configured");
      }

      const response = await axios.post(
        `${gitlabUrl}/api/v4/projects/${projectId}/pipeline`,
        { ref },
        {
          headers: {
            "PRIVATE-TOKEN": token,
          },
        }
      );

      return {
        id: response.data.id,
        status: "success",
        provider: "aws",
        service: "GitLab CI",
        message: `Pipeline ${response.data.id} triggered successfully`,
        timestamp: new Date().toISOString(),
        details: response.data,
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "aws",
        service: "GitLab CI",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }

  async triggerJenkinsBuild(
    jobName: string,
    parameters?: Record<string, string>
  ): Promise<DeploymentStatus> {
    try {
      const jenkinsUrl = process.env.JENKINS_URL;
      const jenkinsUser = process.env.JENKINS_USER;
      const jenkinsToken = process.env.JENKINS_TOKEN;

      if (!jenkinsUrl || !jenkinsUser || !jenkinsToken) {
        throw new Error("Jenkins credentials not configured");
      }

      const auth = Buffer.from(`${jenkinsUser}:${jenkinsToken}`).toString(
        "base64"
      );

      const url = parameters
        ? `${jenkinsUrl}/job/${jobName}/buildWithParameters`
        : `${jenkinsUrl}/job/${jobName}/build`;

      await axios.post(url, parameters || {}, {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      });

      return {
        id: jobName,
        status: "success",
        provider: "aws",
        service: "Jenkins",
        message: `Build ${jobName} triggered successfully`,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        id: "",
        status: "failed",
        provider: "aws",
        service: "Jenkins",
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      };
    }
  }
}

// MCP Server setup
const server = new Server(
  {
    name: "deployment-automation",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const tools: Tool[] = [
  // AWS Tools
  {
    name: "aws_list_ec2",
    description: "List all EC2 instances in AWS",
    inputSchema: {
      type: "object",
      properties: {
        region: { type: "string", description: "AWS region (default: us-east-1)" },
      },
    },
  },
  {
    name: "aws_deploy_ec2",
    description: "Deploy a new EC2 instance",
    inputSchema: {
      type: "object",
      properties: {
        imageId: { type: "string", description: "AMI ID" },
        instanceType: { type: "string", description: "Instance type (e.g., t2.micro)" },
        keyName: { type: "string", description: "SSH key pair name (optional)" },
        region: { type: "string", description: "AWS region (default: us-east-1)" },
      },
      required: ["imageId", "instanceType"],
    },
  },
  {
    name: "aws_list_ecs_clusters",
    description: "List all ECS clusters",
    inputSchema: {
      type: "object",
      properties: {
        region: { type: "string", description: "AWS region (default: us-east-1)" },
      },
    },
  },
  {
    name: "aws_update_ecs_service",
    description: "Update an ECS service (trigger new deployment)",
    inputSchema: {
      type: "object",
      properties: {
        cluster: { type: "string", description: "ECS cluster name" },
        service: { type: "string", description: "ECS service name" },
        region: { type: "string", description: "AWS region (default: us-east-1)" },
      },
      required: ["cluster", "service"],
    },
  },
  {
    name: "aws_list_lambda",
    description: "List all Lambda functions",
    inputSchema: {
      type: "object",
      properties: {
        region: { type: "string", description: "AWS region (default: us-east-1)" },
      },
    },
  },
  // Kubernetes Tools
  {
    name: "k8s_list_pods",
    description: "List all pods in a Kubernetes namespace",
    inputSchema: {
      type: "object",
      properties: {
        namespace: { type: "string", description: "Kubernetes namespace (default: default)" },
        kubeconfigPath: { type: "string", description: "Path to kubeconfig file (optional)" },
      },
    },
  },
  {
    name: "k8s_list_deployments",
    description: "List all deployments in a Kubernetes namespace",
    inputSchema: {
      type: "object",
      properties: {
        namespace: { type: "string", description: "Kubernetes namespace (default: default)" },
        kubeconfigPath: { type: "string", description: "Path to kubeconfig file (optional)" },
      },
    },
  },
  {
    name: "k8s_deploy_manifest",
    description: "Deploy a Kubernetes resource from a manifest file",
    inputSchema: {
      type: "object",
      properties: {
        manifestPath: { type: "string", description: "Path to Kubernetes manifest YAML file" },
        namespace: { type: "string", description: "Kubernetes namespace (default: default)" },
        kubeconfigPath: { type: "string", description: "Path to kubeconfig file (optional)" },
      },
      required: ["manifestPath"],
    },
  },
  {
    name: "k8s_update_deployment",
    description: "Update a Kubernetes deployment with a new image",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Deployment name" },
        namespace: { type: "string", description: "Kubernetes namespace" },
        image: { type: "string", description: "New container image" },
        kubeconfigPath: { type: "string", description: "Path to kubeconfig file (optional)" },
      },
      required: ["name", "namespace", "image"],
    },
  },
  {
    name: "k8s_scale_deployment",
    description: "Scale a Kubernetes deployment",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Deployment name" },
        namespace: { type: "string", description: "Kubernetes namespace" },
        replicas: { type: "number", description: "Number of replicas" },
        kubeconfigPath: { type: "string", description: "Path to kubeconfig file (optional)" },
      },
      required: ["name", "namespace", "replicas"],
    },
  },
  // CI/CD Tools
  {
    name: "cicd_trigger_github_action",
    description: "Trigger a GitHub Actions workflow",
    inputSchema: {
      type: "object",
      properties: {
        owner: { type: "string", description: "Repository owner" },
        repo: { type: "string", description: "Repository name" },
        workflowId: { type: "string", description: "Workflow ID or filename" },
        ref: { type: "string", description: "Git ref (default: main)" },
      },
      required: ["owner", "repo", "workflowId"],
    },
  },
  {
    name: "cicd_trigger_gitlab_pipeline",
    description: "Trigger a GitLab CI pipeline",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string", description: "GitLab project ID" },
        ref: { type: "string", description: "Git ref (default: main)" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "cicd_trigger_jenkins_build",
    description: "Trigger a Jenkins build job",
    inputSchema: {
      type: "object",
      properties: {
        jobName: { type: "string", description: "Jenkins job name" },
        parameters: {
          type: "object",
          description: "Build parameters (optional)",
        },
      },
      required: ["jobName"],
    },
  },
];

// Request handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      // AWS handlers
      case "aws_list_ec2": {
        const deployer = new AWSDeployer(args.region as string);
        const instances = await deployer.listEC2Instances();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, instances, count: instances.length }, null, 2),
            },
          ],
        };
      }

      case "aws_deploy_ec2": {
        const deployer = new AWSDeployer(args.region as string);
        const result = await deployer.deployEC2Instance(
          args.imageId as string,
          args.instanceType as string,
          args.keyName as string | undefined
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "aws_list_ecs_clusters": {
        const deployer = new AWSDeployer(args.region as string);
        const clusters = await deployer.listECSClusters();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, clusters, count: clusters.length }, null, 2),
            },
          ],
        };
      }

      case "aws_update_ecs_service": {
        const deployer = new AWSDeployer(args.region as string);
        const result = await deployer.updateECSService(
          args.cluster as string,
          args.service as string
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "aws_list_lambda": {
        const deployer = new AWSDeployer(args.region as string);
        const functions = await deployer.listLambdaFunctions();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, functions, count: functions.length }, null, 2),
            },
          ],
        };
      }

      // Kubernetes handlers
      case "k8s_list_pods": {
        const deployer = new KubernetesDeployer(args.kubeconfigPath as string | undefined);
        const pods = await deployer.listPods(args.namespace as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, pods, count: pods.length }, null, 2),
            },
          ],
        };
      }

      case "k8s_list_deployments": {
        const deployer = new KubernetesDeployer(args.kubeconfigPath as string | undefined);
        const deployments = await deployer.listDeployments(args.namespace as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ success: true, deployments, count: deployments.length }, null, 2),
            },
          ],
        };
      }

      case "k8s_deploy_manifest": {
        const deployer = new KubernetesDeployer(args.kubeconfigPath as string | undefined);
        const result = await deployer.deployFromManifest(
          args.manifestPath as string,
          (args.namespace as string) || "default"
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "k8s_update_deployment": {
        const deployer = new KubernetesDeployer(args.kubeconfigPath as string | undefined);
        const result = await deployer.updateDeployment(
          args.name as string,
          args.namespace as string,
          args.image as string
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "k8s_scale_deployment": {
        const deployer = new KubernetesDeployer(args.kubeconfigPath as string | undefined);
        const result = await deployer.scaleDeployment(
          args.name as string,
          args.namespace as string,
          args.replicas as number
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      // CI/CD handlers
      case "cicd_trigger_github_action": {
        const cicd = new CICDIntegration();
        const result = await cicd.triggerGitHubAction(
          args.owner as string,
          args.repo as string,
          args.workflowId as string,
          (args.ref as string) || "main"
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "cicd_trigger_gitlab_pipeline": {
        const cicd = new CICDIntegration();
        const result = await cicd.triggerGitLabPipeline(
          args.projectId as string,
          (args.ref as string) || "main"
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "cicd_trigger_jenkins_build": {
        const cicd = new CICDIntegration();
        const result = await cicd.triggerJenkinsBuild(
          args.jobName as string,
          args.parameters as Record<string, string> | undefined
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Unknown tool: ${name}` }),
            },
          ],
          isError: true,
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
          }),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Deployment Automation MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
