
# OsacNetworkingConfig


## Properties

Name | Type
------------ | -------------
`fabricManager` | string
`k8sManager` | string
`netris` | [OsacNetworkingNetris](OsacNetworkingNetris.md)
`provisioningEnabled` | boolean

## Example

```typescript
import type { OsacNetworkingConfig } from '@enclave-wizard-ui/api-client'

// TODO: Update the object below with actual values
const example = {
  "fabricManager": null,
  "k8sManager": null,
  "netris": null,
  "provisioningEnabled": null,
} satisfies OsacNetworkingConfig

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as OsacNetworkingConfig
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


