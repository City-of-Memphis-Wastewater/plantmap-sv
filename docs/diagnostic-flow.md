flowchart TD
A[CLI download command] --> B[Validate download options]
B --> C[Download service]
C --> D{Requested format}
D -->|CSV| E[CSV exporter]
D -->|JSON| F[JSON exporter]
D -->|SVG| G[Plot preparation]
G --> H[SVG exporter]
G --> I{Diagnostic requested?}
I -->|Yes| J[Build diagnostic report]
I -->|No| K[No diagnostic]
H --> L[Save SVG]
J --> M[Save diagnostic JSON]
