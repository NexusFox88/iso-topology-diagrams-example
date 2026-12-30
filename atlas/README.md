# Twenty diagrams to trace and edit

Pick a question, follow one path and change one thing. Each preview opens an SVG. Download the project under it and open it in Studio. To try a local edit with Node.js 20+ and the published CLI, run this in the folder containing your download.

```sh
npx --yes --package=@nexusfox88/iso-topology@0.31.0 isotopo studio diagram.isotopo.json
```

Start with [a cross-zone write](#private-confluence), [a tool loop](#langgraph-tool-loop) or [a read replica](#read-replica). The [field tests](../field-tests/) include a rejected queue edit and a SQL check that a route bypasses.

These are worked examples maintained by the iso-topology team. Each drawing illustrates a model. Check the running deployment separately. Original contributions are covered by the Apache 2.0 license. Fonts, logos and vendor icons retain their own terms. Original contributions are covered by the Apache 2.0 license. Fonts, logos and vendor icons retain their own terms. See [project sources](sources.csv) and [artwork credits by diagram](ARTWORK.md) before reusing a figure.

## AWS

### AWS ingress

Follow each public proxy to the internal load balancer. Where do the branches meet?

[![AWS ingress — Follow each public proxy to the internal load balancer. Where do the branches meet?](field-notes-aws-ingress/diagram.png)](field-notes-aws-ingress/diagram.svg)

[Project](field-notes-aws-ingress/diagram.isotopo.json) · [Full SVG](field-notes-aws-ingress/diagram.svg) · [PNG](field-notes-aws-ingress/diagram.png)

### Private Confluence

Both application instances use the same primary. Follow the write from B before looking at the standby.

[![Private Confluence — Both application instances use the same primary. Follow the write from B before looking at the standby.](field-notes-aws-confluence/diagram.png)](field-notes-aws-confluence/diagram.svg)

[Project](field-notes-aws-confluence/diagram.isotopo.json) · [Full SVG](field-notes-aws-confluence/diagram.svg) · [PNG](field-notes-aws-confluence/diagram.png)

### ECS and SQS

Trace the enqueue and the worker separately. Which service still speaks to the database?

[![ECS and SQS — Trace the enqueue and the worker separately. Which service still speaks to the database?](aws-agent-after/diagram.png)](aws-agent-after/diagram.svg)

[Project](aws-agent-after/diagram.isotopo.json) · [Full SVG](aws-agent-after/diagram.svg) · [PNG](aws-agent-after/diagram.png)

### EKS placement

Compare replica placement across three zones. This is a placement diagram with no traffic arrows.

[![EKS placement — Compare replica placement across three zones. This is a placement diagram with no traffic arrows.](eks-03-distributed/diagram.png)](eks-03-distributed/diagram.svg)

[Project](eks-03-distributed/diagram.isotopo.json) · [Full SVG](eks-03-distributed/diagram.svg) · [PNG](eks-03-distributed/diagram.png)

### EKS target groups

Trace the twelve registered targets. Registration alone does not establish application health.

[![EKS target groups — Trace the twelve registered targets. Registration alone does not establish application health.](eks-targets/diagram.png)](eks-targets/diagram.svg)

[Project](eks-targets/diagram.isotopo.json) · [Full SVG](eks-targets/diagram.svg) · [PNG](eks-targets/diagram.png)

### Cross-account logging

Follow both log streams to the audit account. The archive is outside either application boundary.

[![Cross-account logging — Follow both log streams to the audit account. The archive is outside either application boundary.](cloud-aws-accounts/diagram.png)](cloud-aws-accounts/diagram.svg)

[Project](cloud-aws-accounts/diagram.isotopo.json) · [Full SVG](cloud-aws-accounts/diagram.svg) · [PNG](cloud-aws-accounts/diagram.png)



## Agent workflows

### SQL agent

Trace the last input to Run SQL. Try the two change proposals in the lab before accepting the new label.

[![SQL agent — Trace the last input to Run SQL. Try the two change proposals in the lab before accepting the new label.](field-notes-langchain-sql-agent/diagram.png)](field-notes-langchain-sql-agent/diagram.svg)

[Project](field-notes-langchain-sql-agent/diagram.isotopo.json) · [Full SVG](field-notes-langchain-sql-agent/diagram.svg) · [PNG](field-notes-langchain-sql-agent/diagram.png)

### Supervisor and specialists

Follow a return request. Only the orders specialist has a direct line to the order database.

[![Supervisor and specialists — Follow a return request. Only the orders specialist has a direct line to the order database.](field-notes-langchain-multi-agent/diagram.png)](field-notes-langchain-multi-agent/diagram.svg)

[Project](field-notes-langchain-multi-agent/diagram.isotopo.json) · [Full SVG](field-notes-langchain-multi-agent/diagram.svg) · [PNG](field-notes-langchain-multi-agent/diagram.png)

### LangChain application

Follow the retrieval branch to Documents. Contrast that with a direct model call and a tool call.

[![LangChain application — Follow the retrieval branch to Documents. Contrast that with a direct model call and a tool call.](runtime/diagram.png)](runtime/diagram.svg)

[Project](runtime/diagram.isotopo.json) · [Full SVG](runtime/diagram.svg) · [PNG](runtime/diagram.png)

### LangGraph tool loop

Start at Request. After the tool result is saved the route can return to Model or finish at Answer.

[![LangGraph tool loop — Start at Request. After the tool result is saved the route can return to Model or finish at Answer.](agent-cycle/diagram.png)](agent-cycle/diagram.svg)

[Project](agent-cycle/diagram.isotopo.json) · [Full SVG](agent-cycle/diagram.svg) · [PNG](agent-cycle/diagram.png)



## Infrastructure and data

### Azure Front Door

Separate name resolution, identity and the two origins when tracing a browser request.

[![Azure Front Door — Separate name resolution, identity and the two origins when tracing a browser request.](field-notes-azure-front-door/diagram.png)](field-notes-azure-front-door/diagram.svg)

[Project](field-notes-azure-front-door/diagram.isotopo.json) · [Full SVG](field-notes-azure-front-door/diagram.svg) · [PNG](field-notes-azure-front-door/diagram.png)

### Azure read paths

Compare the SQL and search paths. Which component handles a cached read?

[![Azure read paths — Compare the SQL and search paths. Which component handles a cached read?](field-notes-azure-reads/diagram.png)](field-notes-azure-reads/diagram.svg)

[Project](field-notes-azure-reads/diagram.isotopo.json) · [Full SVG](field-notes-azure-reads/diagram.svg) · [PNG](field-notes-azure-reads/diagram.png)

### From sensors to BigQuery

Find where two device protocols converge before processing and storage.

[![From sensors to BigQuery — Find where two device protocols converge before processing and storage.](field-notes-gcp-sensors/diagram.png)](field-notes-gcp-sensors/diagram.svg)

[Project](field-notes-gcp-sensors/diagram.isotopo.json) · [Full SVG](field-notes-gcp-sensors/diagram.svg) · [PNG](field-notes-gcp-sensors/diagram.png)

### Private name resolution

Trace the VPN leg separately from the DNS lookup for the private API.

[![Private name resolution — Trace the VPN leg separately from the DNS lookup for the private API.](field-notes-hybrid-tunnel/diagram.png)](field-notes-hybrid-tunnel/diagram.svg)

[Project](field-notes-hybrid-tunnel/diagram.isotopo.json) · [Full SVG](field-notes-hybrid-tunnel/diagram.svg) · [PNG](field-notes-hybrid-tunnel/diagram.png)

### Google Cloud event pipeline

Find the archive branch and the message processing path into BigQuery.

[![Google Cloud event pipeline — Find the archive branch and the message processing path into BigQuery.](cloud-gcp-pipeline/diagram.png)](cloud-gcp-pipeline/diagram.svg)

[Project](cloud-gcp-pipeline/diagram.isotopo.json) · [Full SVG](cloud-gcp-pipeline/diagram.svg) · [PNG](cloud-gcp-pipeline/diagram.png)

### GKE request path

Follow a request across the load balancer and locate storage outside the VPC group.

[![GKE request path — Follow a request across the load balancer and locate storage outside the VPC group.](cloud-gcp-container/diagram.png)](cloud-gcp-container/diagram.svg)

[Project](cloud-gcp-container/diagram.isotopo.json) · [Full SVG](cloud-gcp-container/diagram.svg) · [PNG](cloud-gcp-container/diagram.png)

### Kubernetes Service selector

Compare the Service port with the target workload. The line represents selection, not proof of live endpoints.

[![Kubernetes Service selector — Compare the Service port with the target workload. The line represents selection, not proof of live endpoints.](kubernetes-service/diagram.png)](kubernetes-service/diagram.svg)

[Project](kubernetes-service/diagram.isotopo.json) · [Full SVG](kubernetes-service/diagram.svg) · [PNG](kubernetes-service/diagram.png)

### Office cabling

Find Build 02 and its uplink before taking an access switch offline.

[![Office cabling — Find Build 02 and its uplink before taking an access switch offline.](office-network-office-network/diagram.png)](office-network-office-network/diagram.svg)

[Project](office-network-office-network/diagram.isotopo.json) · [Full SVG](office-network-office-network/diagram.svg) · [PNG](office-network-office-network/diagram.png)

### Read replica

Find the writer for Orders and the reader for Reports. Trace the replication edge separately.

[![Read replica — Find the writer for Orders and the reader for Reports. Trace the replication edge separately.](read-routing-replica/diagram.png)](read-routing-replica/diagram.svg)

[Project](read-routing-replica/diagram.isotopo.json) · [Full SVG](read-routing-replica/diagram.svg) · [PNG](read-routing-replica/diagram.png)

### Home lab

Locate the recorder and the hub across the two VLANs before changing camera access.

[![Home lab — Locate the recorder and the hub across the two VLANs before changing camera access.](field-notes-home-lab/diagram.png)](field-notes-home-lab/diagram.svg)

[Project](field-notes-home-lab/diagram.isotopo.json) · [Full SVG](field-notes-home-lab/diagram.svg) · [PNG](field-notes-home-lab/diagram.png)
