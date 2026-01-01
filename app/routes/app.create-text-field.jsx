import { useState, useCallback } from "react";
import { Form, useActionData, useSubmit, useNavigation } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { Page, Layout, Card, TextField, Checkbox, Button, BlockStack, Box, Text } from "@shopify/polaris";
import { authenticate } from "../shopify.server";

import { addBlock } from "../models/metafield.server";

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  
  const title = formData.get("title");
  const label = formData.get("label");
  const required = formData.get("required") === "on" || formData.get("required") === "true";
  const errorMessage = formData.get("errorMessage");

  

  // Save to database (metafield)
  const newBlock = {
      id: crypto.randomUUID(),
      title,
      label,
      required,
      errorMessage,
      enabled: true,
      createdAt: new Date().toISOString()
  };

  await addBlock(admin, newBlock);

  return { success: true };
};

export default function CreateTextField() {
  const shopify = useAppBridge();
  const actionData = useActionData();
  const submit = useSubmit();
  const nav = useNavigation();
  const isSaving = nav.state === "submitting";

  const [formState, setFormState] = useState({
    title: "Untitled",
    label: "",
    required: false,
    errorMessage: "Required",
    applyValidation: false,
  });

  if (actionData?.success) {
    shopify.toast.show("Text field block saved");
  }

  const handleTitleChange = useCallback(
    (value) => setFormState((prev) => ({ ...prev, title: value })),
    [],
  );
  const handleLabelChange = useCallback(
    (value) => setFormState((prev) => ({ ...prev, label: value })),
    [],
  );
  const handleErrorMessageChange = useCallback(
    (value) => setFormState((prev) => ({ ...prev, errorMessage: value })),
    [],
  );
  const handleRequiredChange = useCallback(
    (value) => setFormState((prev) => ({ ...prev, required: value })),
    [],
  );

  const handleSave = () => {
    submit(formState, { method: "post" });
  };

  return (
    <Page 
        title="Text input block"
        primaryAction={{
            content: "Save block",
            onAction: handleSave,
            loading: isSaving,
            disabled: isSaving
        }}
    >
      <Layout>
        <Layout.Section>
             {/* General Section */}
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingSm">General</Text>
                <TextField
                  label="Name"
                  value={formState.title}
                  onChange={handleTitleChange}
                  helpText="This value will not be shown to customers."
                  autoComplete="off"
                />
              </BlockStack>
            </Card>
        </Layout.Section>
        
        <Layout.Section>
             {/* Form Fields Section */}
             <Card>
              <BlockStack gap="400">
                 <Text as="h2" variant="headingSm">Form fields</Text>
                 <TextField
                  label="Label"
                  value={formState.label}
                  onChange={handleLabelChange}
                  autoComplete="off"
                />
                
                <Checkbox
                  label="Customer must fill field to proceed in checkout"
                  checked={formState.required}
                  onChange={handleRequiredChange}
                />

                {formState.required && (
                   <TextField
                      label="Error message (optional)"
                      value={formState.errorMessage}
                      onChange={handleErrorMessageChange}
                      autoComplete="off"
                   />
                )}
              </BlockStack>
             </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
