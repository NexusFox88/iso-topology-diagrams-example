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

## Run the browser check

With Python, Playwright and Chrome installed, run `bash cases/quarkus/run.sh` from the repository root. The script downloads the release, verifies its checksum and installs the extension in a fresh Maven repository. It compiles the example and resolves development dependencies before it starts waiting for the parcel endpoint on port 18349. On a slow connection this preparation can take several minutes.

The [browser check](check.py) edits the Java source and rolls it back. It checks the response, graph, H2 selection and node positions. During a reload it retries a temporary HTTP 503 within the same 15 attempts, with a 25-second budget. The expected parcel code must still appear. Other HTTP errors and class loader timeouts fail the check. To keep background catalog lookups out of this test, the launcher disables Dev UI extension management for this run only.

The manual commands above keep extension management available. To run the app without the component map, restart it without the Maven profile.
