import { useState, useCallback } from "react";
import { Form, useActionData, useLoaderData, useSubmit, useNavigation } from "react-router";
import { useAppBridge } from "@shopify/app-bridge-react";
import { Page, Layout, Card, TextField, Checkbox, Button, BlockStack, Box, Text, Banner, InlineStack, Badge } from "@shopify/polaris";
import { authenticate } from "../shopify.server";

import { getBlockById, updateBlock, deleteBlock } from "../models/metafield.server";

export const loader = async ({ request, params }) => {
  const { admin } = await authenticate.admin(request);
  const { id } = params;

  const block = await getBlockById(admin, id);

  if (!block) {
    throw new Response("Not Found", { status: 404 });
  }

  return { block };
};

export const action = async ({ request, params }) => {
  const { admin } = await authenticate.admin(request);
  const { id } = params;
  const formData = await request.formData();

  const title = formData.get("title");
  const label = formData.get("label");
  const required = formData.get("required") === "on" || formData.get("required") === "true";
  const errorMessage = formData.get("errorMessage");
  const enabled = formData.get("enabled") === "true"; // For the toggle button
  
  const intent = formData.get("intent");

  if (intent === "delete") {
     await deleteBlock(admin, id);
     return { deleted: true };
  }

  // Update database (metafield)
  await updateBlock(admin, id, {
      title,
      label,
      required,
      errorMessage,
      enabled: intent === "toggle-status" ? enabled : undefined
  });
  
  // If standard save (not delete or toggle specific)
  if (intent !== "delete") {
       // We might want to just handle partial updates or full updates. 
       // For simplicty, let's just handle all fields if they are present or merge logic.
       // Actually, easier to just update what is passed.
       const data = {};
       if (title) data.title = title;
       if (label) data.label = label;
       // required is boolean, key exists?
       if (formData.has("required")) data.required = required;
       if (errorMessage) data.errorMessage = errorMessage;
       if (formData.has("enabled")) data.enabled = formData.get("enabled") === "true";

       if (formData.has("enabled")) data.enabled = formData.get("enabled") === "true";

       await updateBlock(admin, id, data);
  }

  return { success: true };
};

export default function EditTextField() {
  const shopify = useAppBridge();
  const { block } = useLoaderData();
  const actionData = useActionData();
  const submit = useSubmit();
  const nav = useNavigation();
  const isSaving = nav.state === "submitting" && nav.formData?.get("intent") === "save";
  const isDeleting = nav.state === "submitting" && nav.formData?.get("intent") === "delete";
  const isToggling = nav.state === "submitting" && nav.formData?.get("intent") === "toggle-status";

  const [formState, setFormState] = useState({
    title: block.title,
    label: block.label,
    required: block.required,
    errorMessage: block.errorMessage || "",
    enabled: block.enabled
  });

  if (actionData?.success && !isSaving && !isToggling) {
      shopify.toast.show("Block updated");
  }
  
  if (actionData?.deleted) {
      shopify.toast.show("Block deleted");
      // Redirect handled by generic redirect or user navigation
      // But usually we should redirect from action. For now, client side redirect:
      window.location.href = "/app"; // fallback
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
    submit({ ...formState, intent: "save", enabled: formState.enabled }, { method: "post" });
  };
  
  const handleDelete = () => {
      submit({ intent: "delete" }, { method: "post" });
  };

  const handleToggleStatus = () => {
      const newStatus = !formState.enabled;
      setFormState(prev => ({ ...prev, enabled: newStatus }));
      submit({ ...formState, enabled: newStatus, intent: "save" }, { method: "post" });
  };

  return (
    <Page 
        title={block.title}
        backAction={{ content: "Home", url: "/app" }}
        titleMetadata={<Badge tone={formState.enabled ? "success" : undefined}>{formState.enabled ? "Enabled" : "Disabled"}</Badge>}
        primaryAction={{
            content: "Save block",
            onAction: handleSave,
            loading: isSaving,
            disabled: isSaving
        }}
        secondaryActions={[
            {
                content: "Delete block",
                destructive: true,
                onAction: handleDelete,
                loading: isDeleting
            }
        ]}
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
            
            <Box paddingBlockStart="400">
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
            </Box>
            
            <Box paddingBlockStart="400">
                 <Text as="p" tone="subdued">
                    Display rules
                    <br/>
                    Show for all orders
                 </Text>
            </Box>
             
            <Box paddingBlockStart="400">
               <Button tone="critical" onClick={handleDelete} loading={isDeleting}>Delete block</Button>
            </Box>

        </Layout.Section>
        
        <Layout.Section variant="oneThird">
             <Card>
                 <BlockStack gap="400">
                     <Text as="h2" variant="headingSm">
                        This block is currently <strong>{formState.enabled ? "enabled" : "disabled"}</strong>
                     </Text>
                     <Box>
                         <Button onClick={handleToggleStatus} loading={isToggling}>
                             {formState.enabled ? "Disable" : "Enable"}
                         </Button>
                     </Box>
                 </BlockStack>
             </Card>
             
             <Box paddingBlockStart="400">
                <Card>
                    <BlockStack gap="400">
                         <Text as="h2" variant="headingSm">Markets</Text>
                         <BlockStack gap="200">
                             <div style={{display: 'flex', gap: '8px'}}><div style={{width: '16px', height: '16px', border: '4px solid black', borderRadius: '50%'}}></div> <Text>Apply to all markets</Text></div>
                             <div style={{display: 'flex', gap: '8px'}}><div style={{width: '16px', height: '16px', border: '1px solid gray', borderRadius: '50%'}}></div> <Text tone="subdued">Apply to selected markets only</Text></div>
                         </BlockStack>
                    </BlockStack>
                </Card>
             </Box>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
