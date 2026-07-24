# Kubernetes: Config &amp; Storage Mindmap

```mermaid
mindmap
  root(("Kubernetes: Config &amp; Storage"))
    ("ConfigMaps &amp; Secrets")
      ("Two ways to store app-wide env vars: ConfigMap (non-sensitive, e.g. an env-specific frontend endpoint that differs across dev/test/prod) vs Secret (sensitive data, e.g. API keys)")
      ("Secrets are NOT encrypted by default — only Base64-ENCODED (trivially reversible); real protection needs encryption at rest and/or external secret storage")
      ("ConfigMap manifest: 'kind: ConfigMap' with a 'data' block of key-value variables")
      ("Consuming a ConfigMap value in a container: use 'valueFrom' (instead of a literal 'value'), with 'configMapKeyRef' naming the ConfigMap and the key to pull")
      ("Secret manifest: 'kind: Secret', 'type: Opaque' (arbitrary user-defined data), 'data: &lt;name&gt;: &lt;base64-value&gt;'")
      ("'Opaque' secret type is for generic hard-coded key-value strings")
    ("Volumes")
      ("A k8s Volume: simply a directory made accessible to the container(s) in a pod")
      ("Volume types: HostPath (mount a directory from the host node), EmptyDir (temporary empty dir, pod-lifetime only), ConfigMap (expose config data as a mounted volume), NFS (mount a Network File System)")
      ("NFS (Network File System): a distributed filesystem protocol letting multiple VMs mount and interact with the same remote filesystem as if it were local")
      ("Declaring/using a volume: define it under the pod's 'volumes:' (name + type), then reference it in the container via 'volumeMounts:' (name + 'mountPath')")
    ("Persistent Storage APIs")
      ("PersistentVolume (PV): a provisioned chunk of storage (local disk or cloud) for persistent data, with a lifecycle INDEPENDENT of any pod — deleting the pod doesn't delete its data")
      ("StorageClass: configuration describing what KIND of PersistentVolume to dynamically provision on request (e.g. gp2/gp3-style storage tiers)")
      ("PersistentVolumeClaim (PVC): a pod's REQUEST for storage (size, optionally a StorageClass) — acts like a 'coupon' the pod uses to bind to an actual PersistentVolume")
      ("Three storage APIs together: PersistentVolume, PersistentVolumeClaim, StorageClass")
      ("'persistentVolumeReclaimPolicy' on a PV: 'Retain' (keep the PV even with no remaining PVCs) or 'Delete' (auto-delete once unclaimed)")
      ("'accessModes' on a PV: ReadWriteOnce (one node at a time), ReadWriteMany (many nodes simultaneously), ReadOnlyMany (many nodes, read-only), ReadWriteOncePod (restricted to a single POD, stricter than ReadWriteOnce's single-node)")
      ("Example local PV: 'kind: PersistentVolume', 'storageClassName: standard', 'persistentVolumeReclaimPolicy: Retain', 'accessModes: ReadWriteMany', 'capacity: storage: &lt;size&gt;'")
      ("Example PVC: 'kind: PersistentVolumeClaim' requesting matching 'accessModes' and 'resources' against an existing PV/StorageClass")
      ("Using a PVC in a pod: define it like any volume but with type 'persistentVolumeClaim', referencing 'claimName: &lt;pvc-name&gt;'")
```
