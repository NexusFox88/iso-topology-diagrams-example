# Artwork and reuse

Use the [project index](sources.csv) to identify the diagram file and its origin. The table below identifies the symbols used in each drawing. A cloud service name alone doesn't tell you which artwork was used.

- **Built-in** refers to the renderer's geometric shapes and its own glyphs. The AWS, Azure and Google Cloud service references ending in `@1` use generic glyphs from the [built-in packs](https://github.com/NexusFox88/iso-topology/tree/6f243587d534228c3e4c392f3c157840a8497b44/internal/provider/packs).
- **AWS artwork** refers to the [AWS architecture icons](https://aws.amazon.com/architecture/icons/) embedded in two examples. The ECS and SQS example uses the Application Load Balancer, ECS, SQS, RDS and ElastiCache icons. The EKS target groups example uses the Application Load Balancer icon. Keep these in the context of their diagrams and check AWS's current terms before reuse. The repository license does not cover AWS artwork.
- **Kubernetes resources** refers to the Kubernetes community's [Service](https://github.com/kubernetes/community/blob/fe52063599ddeecef8f13aaa405d5d382e87ba49/icons/svg/resources/unlabeled/svc.svg) and [Deployment](https://github.com/kubernetes/community/blob/fe52063599ddeecef8f13aaa405d5d382e87ba49/icons/svg/resources/unlabeled/deploy.svg) icons. The embedded SVG files match the originals. The [icon set](https://github.com/kubernetes/community/tree/fe52063599ddeecef8f13aaa405d5d382e87ba49/icons) offers Apache-2.0 or CC BY 4.0. These examples use the Apache-2.0 option.
- **Simple Icons** identifies the Kubernetes and LangChain marks from [Simple Icons](https://github.com/simple-icons/simple-icons/blob/bdb4f106a53f2468024038146b41b590200caa87/LICENSE.md) under CC0-1.0. Names and marks belong to their respective owners. No endorsement is implied.
- **Typography** uses Source Sans Pro where fonts are embedded in SVG. Keep the [Adobe copyright and SIL Open Font License](SourceSansPro-OFL.txt) with the font files.

| Example | Artwork in the project |
| --- | --- |
| [AWS ingress](field-notes-aws-ingress/diagram.svg) | Built-in |
| [Private Confluence](field-notes-aws-confluence/diagram.svg) | Built-in |
| [ECS and SQS](aws-agent-after/diagram.svg) | Built-in, AWS artwork |
| [EKS placement](eks-03-distributed/diagram.svg) | Simple Icons (Kubernetes) |
| [EKS target groups](eks-targets/diagram.svg) | Built-in, AWS artwork, Simple Icons (Kubernetes) |
| [Cross-account logging](cloud-aws-accounts/diagram.svg) | AWS service labels with built-in glyphs |
| [SQL agent](field-notes-langchain-sql-agent/diagram.svg) | Built-in, Simple Icons (LangChain) |
| [Supervisor and specialists](field-notes-langchain-multi-agent/diagram.svg) | Built-in, Simple Icons (LangChain) |
| [LangChain application](runtime/diagram.svg) | Built-in |
| [LangGraph tool loop](agent-cycle/diagram.svg) | Built-in |
| [Azure Front Door](field-notes-azure-front-door/diagram.svg) | Built-in, Azure service labels with built-in glyphs |
| [Azure read paths](field-notes-azure-reads/diagram.svg) | Built-in, Azure service labels with built-in glyphs |
| [From sensors to BigQuery](field-notes-gcp-sensors/diagram.svg) | Built-in, Google Cloud service labels with built-in glyphs |
| [Private name resolution](field-notes-hybrid-tunnel/diagram.svg) | Built-in |
| [Google Cloud event pipeline](cloud-gcp-pipeline/diagram.svg) | Google Cloud service labels with built-in glyphs |
| [GKE request path](cloud-gcp-container/diagram.svg) | Google Cloud service labels with built-in glyphs |
| [Kubernetes Service selector](kubernetes-service/diagram.svg) | Kubernetes resources |
| [Office cabling](office-network-office-network/diagram.svg) | Built-in |
| [Read replica](read-routing-replica/diagram.svg) | Built-in |
| [Home lab](field-notes-home-lab/diagram.svg) | Built-in |
