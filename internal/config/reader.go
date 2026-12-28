package config

import (
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"strings"

	"github.com/rh-ecosystem-edge/enclave-wizard/internal/models"
	"gopkg.in/yaml.v3"
)

type Reader struct {
	enclaveDir string
}

func NewReader(enclaveDir string) *Reader {
	return &Reader{enclaveDir: enclaveDir}
}

func (r *Reader) ConfigExists() bool {
	_, err := os.Stat(filepath.Join(r.enclaveDir, "config", "global.yaml"))
	return err == nil
}

// globalWithDiscoveryHosts captures discovery_hosts that may appear in global.yaml
// so we can merge them into CloudInfraConfig.
type globalWithDiscoveryHosts struct {
	models.GlobalConfig `yaml:",inline"`
	DiscoveryHosts      []models.HostEntry `yaml:"discovery_hosts,omitempty"`
}

func (r *Reader) ReadAll() (*models.EnclaveConfig, error) {
	globalRaw, err := r.readGlobalRaw()
	if err != nil {
		return nil, fmt.Errorf("reading global.yaml: %w", err)
	}
	certs, err := r.readCertificates()
	if err != nil {
		return nil, fmt.Errorf("reading certificates.yaml: %w", err)
	}
	infra, err := r.readCloudInfra()
	if err != nil {
		return nil, fmt.Errorf("reading cloud_infra.yaml: %w", err)
	}

	// cloud_infra.yaml is the canonical location; fall back to global.yaml
	if len(infra.DiscoveryHosts) == 0 && len(globalRaw.DiscoveryHosts) > 0 {
		infra.DiscoveryHosts = globalRaw.DiscoveryHosts
	}

	cfg := &models.EnclaveConfig{
		Global:       globalRaw.GlobalConfig,
		Certificates: *certs,
		CloudInfra:   *infra,
	}
	clearTemplatePlaceholders(cfg)

	r.mergePluginConfigs(cfg)

	return cfg, nil
}

func (r *Reader) mergePluginConfigs(cfg *models.EnclaveConfig) {
	pluginsDir := filepath.Join(r.enclaveDir, "config", "plugins")

	osac, _ := readYAMLFile[osacPluginConfig](filepath.Join(pluginsDir, "osac.yaml"))
	if osac != nil {
		cfg.Global.OsacNicoConfig = osac.OsacNicoConfig
		if osac.OsacAapLicenseFile != "" {
			cfg.Global.OsacAapLicenseFile = &osac.OsacAapLicenseFile
		}
		if osac.OsacBYODatabase {
			cfg.Global.OsacBYODatabase = &osac.OsacBYODatabase
		}
		if osac.OsacDatabaseUrl != "" {
			cfg.Global.OsacDatabaseUrl = &osac.OsacDatabaseUrl
		}
		if osac.OsacDnsClass != "" {
			cfg.Global.OsacDnsClass = &osac.OsacDnsClass
		}
		if osac.OsacDnsZone != "" {
			cfg.Global.OsacDnsZone = &osac.OsacDnsZone
		}
		if osac.OsacNetworking != nil {
			cfg.Global.OsacNetworking = osac.OsacNetworking
		}
		if len(osac.ClusterFulfillmentConfig) > 0 {
			cfg.Global.ClusterFulfillmentConfig = osac.ClusterFulfillmentConfig
		}
		if len(osac.OsacProfilesList) > 0 {
			cfg.Global.OsacProfilesList = osac.OsacProfilesList
		}
		if osac.OsacBcmEnabled != nil {
			cfg.Global.OsacBcmEnabled = osac.OsacBcmEnabled
		}
		if osac.OsacBcmUrl != "" {
			cfg.Global.OsacBcmUrl = &osac.OsacBcmUrl
		}
		if osac.OsacBcmCert != "" {
			cfg.Global.OsacBcmCert = &osac.OsacBcmCert
		}
		if osac.OsacBcmKey != "" {
			cfg.Global.OsacBcmKey = &osac.OsacBcmKey
		}
		if osac.OsacBcmCaCert != "" {
			cfg.Global.OsacBcmCaCert = &osac.OsacBcmCaCert
		}
		if osac.OsacBcmInsecureSkipVerify != nil {
			cfg.Global.OsacBcmInsecureSkipVerify = osac.OsacBcmInsecureSkipVerify
		}
		if osac.OsacBcmHostClass != "" {
			cfg.Global.OsacBcmHostClass = &osac.OsacBcmHostClass
		}
		if osac.OsacBcmBmhNamespace != "" {
			cfg.Global.OsacBcmBmhNamespace = &osac.OsacBcmBmhNamespace
		}
		if osac.OsacMetal3Enabled != nil {
			cfg.Global.OsacMetal3Enabled = osac.OsacMetal3Enabled
		}
		if osac.OsacMetal3Namespace != "" {
			cfg.Global.OsacMetal3Namespace = &osac.OsacMetal3Namespace
		}
		if osac.OsacMetal3HostClass != "" {
			cfg.Global.OsacMetal3HostClass = &osac.OsacMetal3HostClass
		}
		if osac.OsacNetboxEnabled != nil {
			cfg.Global.OsacNetboxEnabled = osac.OsacNetboxEnabled
		}
		if osac.OsacNetboxUrl != "" {
			cfg.Global.OsacNetboxUrl = &osac.OsacNetboxUrl
		}
		if osac.OsacNetboxBmhNamespace != "" {
			cfg.Global.OsacNetboxBmhNamespace = &osac.OsacNetboxBmhNamespace
		}
		if osac.OsacNetboxTokenSecret != "" {
			cfg.Global.OsacNetboxTokenSecret = &osac.OsacNetboxTokenSecret
		}
		if osac.OsacNetboxTokenSecretKey != "" {
			cfg.Global.OsacNetboxTokenSecretKey = &osac.OsacNetboxTokenSecretKey
		}
		if osac.OsacNetboxTokenValue != "" {
			cfg.Global.OsacNetboxTokenValue = &osac.OsacNetboxTokenValue
		}
		if osac.OsacNetboxCaCert != "" {
			cfg.Global.OsacNetboxCaCert = &osac.OsacNetboxCaCert
		}
		if osac.OsacNetboxCaSecret != "" {
			cfg.Global.OsacNetboxCaSecret = &osac.OsacNetboxCaSecret
		}
		if osac.OsacNetboxAllowInsecureHTTP != nil {
			cfg.Global.OsacNetboxAllowInsecureHTTP = osac.OsacNetboxAllowInsecureHTTP
		}
	}

	rhbk, _ := readYAMLFile[rhbkPluginConfig](filepath.Join(pluginsDir, "rhbk.yaml"))
	if rhbk != nil {
		if rhbk.RhbkInstances > 0 {
			cfg.Global.RhbkInstances = &rhbk.RhbkInstances
		}
		if rhbk.RhbkDeployDatabase != nil {
			cfg.Global.RhbkDeployDatabase = rhbk.RhbkDeployDatabase
		}
		if rhbk.RhbkDbSize != "" {
			cfg.Global.RhbkDbSize = &rhbk.RhbkDbSize
		}
	}
}

type osacPluginConfig struct {
	models.OsacNicoConfig       `yaml:",inline"`
	OsacAapLicenseFile          string                       `yaml:"osacAapLicenseFile,omitempty"`
	OsacBYODatabase             bool                         `yaml:"osacBYODatabase,omitempty"`
	OsacDatabaseUrl             string                       `yaml:"osacDatabaseUrl,omitempty"`
	OsacDnsClass                string                       `yaml:"osacDnsClass,omitempty"`
	OsacDnsZone                 string                       `yaml:"osacDnsZone,omitempty"`
	OsacNetworking              *models.OsacNetworkingConfig `yaml:"osacNetworking,omitempty"`
	OsacProfilesList            []string                     `yaml:"osacProfilesList,omitempty"`
	OsacBcmEnabled              *bool                        `yaml:"osacBcmEnabled,omitempty"`
	OsacBcmUrl                  string                       `yaml:"osacBcmUrl,omitempty"`
	OsacBcmCert                 string                       `yaml:"osacBcmCert,omitempty"`
	OsacBcmKey                  string                       `yaml:"osacBcmKey,omitempty"`
	OsacBcmCaCert               string                       `yaml:"osacBcmCaCert,omitempty"`
	OsacBcmInsecureSkipVerify   *bool                        `yaml:"osacBcmInsecureSkipVerify,omitempty"`
	OsacBcmHostClass            string                       `yaml:"osacBcmHostClass,omitempty"`
	OsacBcmBmhNamespace         string                       `yaml:"osacBcmBmhNamespace,omitempty"`
	OsacMetal3Enabled           *bool                        `yaml:"osacMetal3Enabled,omitempty"`
	OsacMetal3Namespace         string                       `yaml:"osacMetal3Namespace,omitempty"`
	OsacMetal3HostClass         string                       `yaml:"osacMetal3HostClass,omitempty"`
	OsacNetboxEnabled           *bool                        `yaml:"osacNetboxEnabled,omitempty"`
	OsacNetboxUrl               string                       `yaml:"osacNetboxUrl,omitempty"`
	OsacNetboxBmhNamespace      string                       `yaml:"osacNetboxBmhNamespace,omitempty"`
	OsacNetboxTokenSecret       string                       `yaml:"osacNetboxTokenSecret,omitempty"`
	OsacNetboxTokenSecretKey    string                       `yaml:"osacNetboxTokenSecretKey,omitempty"`
	OsacNetboxTokenValue        string                       `yaml:"osacNetboxTokenValue,omitempty"`
	OsacNetboxCaCert            string                       `yaml:"osacNetboxCaCert,omitempty"`
	OsacNetboxCaSecret          string                       `yaml:"osacNetboxCaSecret,omitempty"`
	OsacNetboxAllowInsecureHTTP *bool                        `yaml:"osacNetboxAllowInsecureHTTP,omitempty"`
	ClusterFulfillmentConfig    map[string]string            `yaml:"clusterFulfillmentConfig,omitempty"`
}

type rhbkPluginConfig struct {
	RhbkInstances      int    `yaml:"rhbk_instances,omitempty"`
	RhbkDeployDatabase *bool  `yaml:"rhbk_deploy_database,omitempty"`
	RhbkDbSize         string `yaml:"rhbk_db_size,omitempty"`
}

func (r *Reader) readGlobalRaw() (*globalWithDiscoveryHosts, error) {
	return readYAMLFile[globalWithDiscoveryHosts](filepath.Join(r.enclaveDir, "config", "global.yaml"))
}

func (r *Reader) readCertificates() (*models.CertificatesConfig, error) {
	return readYAMLFile[models.CertificatesConfig](filepath.Join(r.enclaveDir, "config", "certificates.yaml"))
}

func (r *Reader) readCloudInfra() (*models.CloudInfraConfig, error) {
	return readYAMLFile[models.CloudInfraConfig](filepath.Join(r.enclaveDir, "config", "cloud_infra.yaml"))
}

func clearTemplatePlaceholders(cfg *models.EnclaveConfig) {
	clearStringFields(&cfg.Global)
	clearStringFields(&cfg.Certificates)
	for i := range cfg.Global.AgentHosts {
		clearStringFields(&cfg.Global.AgentHosts[i])
	}
	for i := range cfg.CloudInfra.DiscoveryHosts {
		clearStringFields(&cfg.CloudInfra.DiscoveryHosts[i])
	}
}

func clearStringFields(ptr any) {
	v := reflect.ValueOf(ptr).Elem()
	for i := 0; i < v.NumField(); i++ {
		f := v.Field(i)
		switch f.Kind() {
		case reflect.String:
			if f.CanSet() && strings.Contains(f.String(), "YOUR_") {
				f.SetString("")
			}
		case reflect.Pointer:
			if !f.IsNil() && f.Type().Elem().Kind() == reflect.String {
				if strings.Contains(f.Elem().String(), "YOUR_") {
					f.Set(reflect.Zero(f.Type()))
				}
			}
		case reflect.Struct:
			if f.CanAddr() {
				clearStringFields(f.Addr().Interface())
			}
		}
	}
}

func readYAMLFile[T any](path string) (*T, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		if os.IsNotExist(err) {
			var zero T
			return &zero, nil
		}
		return nil, err
	}
	var result T
	if err := yaml.Unmarshal(data, &result); err != nil {
		return nil, fmt.Errorf("parsing %s: %w", filepath.Base(path), err)
	}
	return &result, nil
}
