# Keep the H2 path selected through a Java edit

[Watch the Dev UI recording](parcel.mp4) · [Download the extension and sample](https://github.com/NexusFox88/iso-topology/releases/download/reviews-v0.1.0/iso-topology-quarkus-0.1.0.tar.gz)

![Parcel app after adding CheckDigit, with the H2 path still selected](after.png)

This is a separate dev-mode extension for Quarkus 4.0.2. The input comes from the running application's CDI injections. To reproduce with JDK 21+, Maven 3.9 and a browser, extract the download, enter the extracted directory and run

```sh
bash install.sh
cd example
mvn -Pcomponent-map io.quarkus:quarkus-maven-plugin:4.0.2:dev
```

Open [Dev UI](http://localhost:8080/q/dev-ui/), choose **Component map**, select **H2** under **Trace back from** and switch to **Isometric**. Trace the arrows from ParcelApi through Dispatch and ParcelStore to H2.

In a second terminal in `example`, run

```sh
curl http://localhost:8080/parcels/QK-104
git apply check-digit.patch
curl http://localhost:8080/parcels/QK-104
git apply -R check-digit.patch
curl http://localhost:8080/parcels/QK-104
```

Wait for each reload before moving on. Repeat the request if it arrives before the scan. The code ends in `-5` only while CheckDigit is present. The graph gains one component and one relationship. H2 stays selected. Existing nodes keep their positions.

For an automated run from a checkout of this repository, use `bash cases/quarkus/run.sh` with Python, Playwright and Chrome installed. It uses a temporary Maven cache and port 18349. The [browser check](check.py) fails if the endpoint, graph, selection or coordinates disagree. The launcher also checks the server log for class loader timeouts. To disable the extension in a manual run, restart without the Maven profile.
