
# PluginsConfig


## Properties

Name | Type
------------ | -------------
`$schema` | string
`aapDefaults` | [AAPConfig](AAPConfig.md)
`clusterFulfillmentConfig` | { [key: string]: string; }
`enabledPlugins` | Array&lt;string&gt;
`lvmsDefaults` | [LVMSConfig](LVMSConfig.md)
`odfDefaults` | [ODFConfig](ODFConfig.md)
`osacAapLicenseFile` | string
`osacBYODatabase` | boolean
`osacBcmBmhNamespace` | string
`osacBcmCaCert` | string
`osacBcmCert` | string
`osacBcmEnabled` | boolean
`osacBcmHostClass` | string
`osacBcmInsecureSkipVerify` | boolean
`osacBcmKey` | string
`osacBcmUrl` | string
`osacDatabaseUrl` | string
`osacDnsClass` | string
`osacDnsZone` | string
`osacMetal3Enabled` | boolean
`osacMetal3HostClass` | string
`osacMetal3Namespace` | string
`osacNetboxAllowInsecureHTTP` | boolean
`osacNetboxBmhNamespace` | string
`osacNetboxCaCert` | string
`osacNetboxCaSecret` | string
`osacNetboxEnabled` | boolean
`osacNetboxTokenSecret` | string
`osacNetboxTokenSecretKey` | string
`osacNetboxTokenValue` | string
`osacNetboxUrl` | string
`osacNetworking` | [OsacNetworkingConfig](OsacNetworkingConfig.md)
`osacNicoClientId` | string
`osacNicoClientSecret` | string
`osacNicoEnabled` | boolean
`osacNicoMachinePoolSelector` | { [key: string]: string; }
`osacNicoOrg` | string
`osacNicoSiteId` | string
`osacNicoTokenUrl` | string
`osacNicoUrl` | string
`osacProfilesList` | Array&lt;string&gt;
`rhbkDbSize` | string
`rhbkDeployDatabase` | boolean
`rhbkInstances` | number
`trustManagerDefaults` | [TrustManagerConfig](TrustManagerConfig.md)
`vastDefaults` | [VASTConfig](VASTConfig.md)

## Example

```typescript
import type { PluginsConfig } from '@enclave-wizard-ui/api-client'

// TODO: Update the object below with actual values
const example = {
  "$schema": null,
  "aapDefaults": null,
  "clusterFulfillmentConfig": null,
  "enabledPlugins": null,
  "lvmsDefaults": null,
  "odfDefaults": null,
  "osacAapLicenseFile": null,
  "osacBYODatabase": null,
  "osacBcmBmhNamespace": null,
  "osacBcmCaCert": null,
  "osacBcmCert": null,
  "osacBcmEnabled": null,
  "osacBcmHostClass": null,
  "osacBcmInsecureSkipVerify": null,
  "osacBcmKey": null,
  "osacBcmUrl": null,
  "osacDatabaseUrl": null,
  "osacDnsClass": null,
  "osacDnsZone": null,
  "osacMetal3Enabled": null,
  "osacMetal3HostClass": null,
  "osacMetal3Namespace": null,
  "osacNetboxAllowInsecureHTTP": null,
  "osacNetboxBmhNamespace": null,
  "osacNetboxCaCert": null,
  "osacNetboxCaSecret": null,
  "osacNetboxEnabled": null,
  "osacNetboxTokenSecret": null,
  "osacNetboxTokenSecretKey": null,
  "osacNetboxTokenValue": null,
  "osacNetboxUrl": null,
  "osacNetworking": null,
  "osacNicoClientId": null,
  "osacNicoClientSecret": null,
  "osacNicoEnabled": null,
  "osacNicoMachinePoolSelector": null,
  "osacNicoOrg": null,
  "osacNicoSiteId": null,
  "osacNicoTokenUrl": null,
  "osacNicoUrl": null,
  "osacProfilesList": null,
  "rhbkDbSize": null,
  "rhbkDeployDatabase": null,
  "rhbkInstances": null,
  "trustManagerDefaults": null,
  "vastDefaults": null,
} satisfies PluginsConfig

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as PluginsConfig
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


