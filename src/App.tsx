import { ApiReferenceReact } from "@scalar/api-reference-react";
import "@scalar/api-reference-react/style.css";

// Scalar renders markdown tables with `table-layout: fixed`, so every column
// gets the same width and short first columns (remote names, parameters,
// status codes) wrap mid-word. Size columns by content instead, and keep
// the (short) header labels on one line.
const customCss = `
.markdown table {
  table-layout: auto;
}
.markdown table :is(th, td):first-child {
  min-width: 7.5rem;
}
.markdown table :is(th, td):nth-child(2) {
  min-width: 6rem;
}
.markdown table th {
  white-space: nowrap;
}
.markdown table :is(th, td) code {
  word-break: normal;
  overflow-wrap: anywhere;
}
`;

function App() {
  return (
    <ApiReferenceReact
      configuration={{
        url: "/openapi.yaml",
        theme: "saturn",
        layout: "modern",
        darkMode: true,
        customCss,
        hideModels: false,
        expandAllModelSections: true,
        showDeveloperTools: "localhost",
        defaultHttpClient: {
          targetKey: "js",
          clientKey: "axios",
        },
        metaData: {
          title: "Rclone RC API Reference",
          description:
            "Comprehensive API documentation for the Rclone Remote Control API",
        },
      }}
    />
  );
}

export default App;
