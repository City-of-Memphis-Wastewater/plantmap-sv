# plantmap-sv

Plantmap-sv is a Cesium-based Svelte map app for visualizing live SCADA data from the Emerson Ovation EDS SOAP API. Administrators can also add GIS assets to their map.

City of Memphis Wastewater is now self-hosting an instance of plantmap-sv, for T.E Maxson Wastewater Treatment Facility.

Instead of traditional SCADA graphics that are often limited to a few expensive workstations, we can now give operators something intuitive that they can see on their phones and laptops. EDS data is read-only relative to Emerson Ovation data. Plantmap-sv is also read-only.

**Emerson Ovation users:** PlantMap is free, open-source, permissively licensed, and configurable for your facility.

## Installation from npm

**NOTICE: Installation from source code is currently recommended, rather than an npm installaton.**
See source code installation in the "Run from Source Code" section.

Install

```bash
npm config set allow-scripts esbuild --location=user
npm install --global plantmap-sv
```

Then, check and setup your instance.

```bash
plantmap-sv --version
plantmap-sv --help
plantmap-sv setup
```

The setup process creates the application configuration and secret storage in your user application directory, `~/.plantmap-sv/`.

Configuration can be edited directly at `~/.plantmap-sv/.memphis-config/values.json`.

### Sensor Configuration

Create your plant's sensor configuration at:

```text
~/.plantmap-sv/instance/sensors/sensors.json
```

Use the example configuration distributed with PlantMap as a reference for defining your own sensors. It should look like this:

```json
{
	"M100FI": {
		"id": "M100FI",
		"name": "Plant Influent",
		"lat": null,
		"lon": null,
		"altitude": null,
		"value": 66.7,
		"unit": "MGD",
		"precision": 2,
		"status": "normal"
	},
	"FI8001": {
		"id": "FI8001",
		"name": "Plant Effluent",
		"lat": null,
		"lon": null,
		"altitude": null,
		"value": 55.4,
		"unit": "MGD",
		"precision": 2,
		"status": "normal"
	}
}
```

Each sensor associates its geographic location with its corresponding Emerson Ovation IDCS tag and other metadata.
If a null value is provided for location, the value will show in the Telemetry HUD but not on the map.

The value atrribute is the default fallback value if the EDS API call is unsuccessful.

Ideally in the future more of the point configuration can be pulled from the Ovation system.
**Do not modify the bundled demo configuration** at `static/instance/demo/sensors/sensors.json` to represent your plant. Use `~/.plantmap-sv/instance/sensors/sensors.json`, which takes precedence.

### GeoJSON Assets

Place plant-specific GeoJSON files in:

```text
~/.plantmap-sv/instance/geojson/
```

These assets are loaded by the application independently of the source installation.

Nested folders within this directory will not be used for geojson loading, so files can be suppressed by adding them to a directory like `~/.plantmap-sv/instance/geojson/hide/`.

### Emerson Ovation EDS

This application is made to work smoothly with an existing Emerson Ovation EDS server. Your EDS server must expose the EDS SOAP API, typically on port 43080.

Configure the EDS connection and other application settings through the PlantMap setup process.

## Running PlantMap

The CLI can be used to run a local development instance or start the production application.

### Development

To launch the local development server:

```bash
plantmap-sv start --dev
```

This starts the development application and opens the local PlantMap interface in your browser.

### Production

To start the production application:

```bash
plantmap-sv start
```

The production server uses the configured application settings and listens on its configured port.

The server can be hosted on a dedicated machine within your facility's network, making PlantMap available to other authorized devices.

PlantMap can be hosted on a dedicated facility server with appropriately restricted network access to the EDS server. Deployment should follow the facility's OT network segmentation and security requirements.

## Command-Line Interface

The PlantMap CLI also provides operational tools independent of starting the application server.

```bash
plantmap-sv --help
```

Available commands:

| Command    | Description                                                                          |
| ---------- | ------------------------------------------------------------------------------------ |
| `start`    | Start the production or development server.                                          |
| `setup`    | Configure PlantMap.                                                                  |
| `plot`     | Generate a plot URL from plant tags and time parameters, and launch it in a browser. |
| `download` | Download plant telemetry for specified tags and time parameters.                     |
| `secret`   | List secrets stored in the application directory.                                    |
| `config`   | List configuration values stored in the application directory.                       |
| `status`   | Query the configured application's status endpoint.                                  |
| `email`    | Send a file to a configured recipient using SMTP settings.                           |
| `report`   | Run configured data downloads and email the resulting attachments.                   |
| `help`     | Display CLI usage information.                                                       |

### Plotting and Downloads

PlantMap can be used as a command-line telemetry client without requiring the user to navigate the application manually.

The `plot` command generates a URL from selected plant tags and time parameters, then launches the browser.

Depending on the configured application endpoints, plots can be opened against either:

- A locally running development instance.
- A separately hosted PlantMap server.

The `download` command retrieves historical plant telemetry for specified tags and time parameters.

Additional options are available through individual command help:

```bash
plantmap-sv plot --help
plantmap-sv download --help
plantmap-sv status --help
plantmap-sv report --help
```

### Status and Reporting

The CLI can query the configured PlantMap server's status endpoint, allowing operators and administrators to check application availability.

The reporting functionality provides a unified way to configure telemetry downloads and email their resulting files.

Reports support configurable tags, time ranges, sampling intervals, output formats, and email delivery.

## Run from Source Code

The PlantMap source repository is available on GitHub:

[https://github.com/City-of-Memphis-Wastewater/plantmap-sv](https://github.com/City-of-Memphis-Wastewater/plantmap-sv)

To work on the application itself:

```bash
git clone https://github.com/City-of-Memphis-Wastewater/plantmap-sv.git
cd plantmap-sv
```

Install and ensure cesium assets.

```bash
npm install
npm run copy:cesium
```

Run the development server.

```
npm run dev
```

Build the application:

```bash
npm run build
```

The production build can also be started directly using the Node adapter:

```bash
node build
```

## Instance Paths and Deployment Considerations

PlantMap normally resolves its application data directory relative to the configured user environment.

On Windows deployments, the account running the application may differ from the account used to configure PlantMap.

For example, a Windows Task Scheduler service may run under a privileged account while the application was initially configured by another user.

This can result in PlantMap looking for plant-specific assets in the wrong user directory.

If necessary, explicitly identify the instance directory using an environment variable:

```dotenv
PLANTMAP_INSTANCE_DIR=C:\Users\EditingUser\.plantmap-sv\instance
```

Ensure the account running the application has appropriate permissions to access the configured instance directory.

## Dependencies

- cesium
- three
- three-geo
- proj4
- zod
- memphis-settings: https://github.com/City-of-Memphis-Wastewater/memphis-settings

## Screenshot

Self-hosted and configured instance of `plantmap-sv` for T.E. Maxson Wastewater Treatment Plant in Memphis, Tennessee

<p align="center">
<img src="https://raw.githubusercontent.com/City-of-Memphis-Wastewater/plantmap-sv/main/assets/plantmap-sv-v0.0.08-maxson.png" width="900">
</p>

<br>
<p align="center">
<img src="https://raw.githubusercontent.com/City-of-Memphis-Wastewater/plantmap-sv/main/assets/plantmap-screenshot-geojson-121026.png" width="900">
</p>

<br>
<p align="center">
<img src="https://raw.githubusercontent.com/City-of-Memphis-Wastewater/plantmap-sv/main/assets/plantmap-plot-121026.png" width="900">
</p>

## URLs

Downloading and plotting is made easily repeatable through the URL formats available.

Use date ranges or use the days attribute to create an easily clickable and reusable URL.

```text
{protocol}://{host}:{port}/plot?tags=M100FI,FI8001,M310LI&days=7
{protocol}://{host}:{port}/plot?tags=M100FI,FI8001,M310LI&start=10-01-26&end=10-08-26
{protocol}://{host}:{port}/api/download?tags=M100FI,FI8001,M310LI&days=7&format=csv
```

## Security

`plantmap-sv` uses [memphis-setting](https://github.com/City-of-Memphis-Wastewater/memphis-settings) to secure passwords and other values.

Because the `memphis-secret` module in the `memphis-settings` library uses a AES-256-GCM encrypted local database file in an app directory outside of the tracked source code repository, usage is cross-platform, even on systems without an OS-based keyring, like Termux.

These `plantmap-sv` EDS and SMTP values are encrypted with `memphis-secret`:

- eds/password
- eds/username
- email/send-address
- email/send-password

These `plantmap-sv` values are stored plain-text with `memphis-config`:

```json
{
	"eds": {
		"protocol": "redacted",
		"host": "redacted",
		"soapPort": 43080,
		"iessSuffix": "redacted",
		"tabularMaxPolls": 20,
		"tabularPollTimeoutMs": 1000,
		"debug": false
	},
	"email": {
		"smtp-host": "smtp.gmail.com",
		"smtp-port": 587,
		"smtp-security": "starttls"
	},
	"appServer": {
		"host": "redacted",
		"devPort": 5173,
		"prodPort": 4000,
		"debug": false
	},
	"site": {
		"longitude": -90.0,
		"latitude": 35.0,
		"cameraAltitude": 1100
	}
}
```

Setup secrets and config using `npx plantmap-sv setup`.

Plaintext config can be edited directly.

Edit and investigate secrets like this:

```
npx memphis-settings --app-dir "~/.plantmap-sv" secret list
npx memphis-settings --app-dir "~/.plantmap-sv" secret --help
```

Please keep IP addresses and passwords private.

## Source

https://github.com/City-of-Memphis-Wastewater/plantmap-sv
