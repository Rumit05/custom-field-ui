import React, { useState, useEffect } from "react";
import {
  reactExtension,
  TextField,
  useApplyNoteChange,
  useNote,
  useSettings,
  BlockStack,
  Text,
  SkeletonText,
  useBuyerJourneyIntercept,
  useShop
} from '@shopify/ui-extensions-react/checkout';

// 1. Export the extension
export default reactExtension(
  'purchase.checkout.block.render',
  () => <Extension />,
);

function Extension() {
  // Use hooks to interact with checkout
  const note = useNote();
  const applyNoteChange = useApplyNoteChange();
  const { myshopifyDomain } = useShop();
  const { block_id } = useSettings();
  
  const [currentNote, setCurrentNote] = useState(note || "");
  const [initialNote] = useState(note || "");
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  useEffect(() => {
    if (block_id) {
       setLoading(true);
       setFetchError(null);
       const fetchConfig = async () => {
         try {
           // -------------------------------------------------------------------------
           // CRITICAL: This URL *CHANGES* every time you run `npm run dev`.
           // You MUST update this value to match the "Using URL" in your terminal.
           // -------------------------------------------------------------------------
           const APP_URL = "https://violations-delete-powerseller-ent.trycloudflare.com"; 
           console.log(myshopifyDomain)

           const response = await fetch(`${APP_URL}/api/block/${block_id}?shop=${myshopifyDomain}`);
           if (!response.ok) {
             throw new Error(`API returned ${response.status}`);
           }
           const data = await response.json();
           console.log("Block config fetched:", data);  
           if (data.block) {
             setConfig(data.block);
           }
         } catch (e) {
             console.error("Failed to fetch block config:", e);
             setFetchError(e.toString());
         } finally {
             setLoading(false);
         }
       }
       fetchConfig();
    }
  }, [block_id]);

  useBuyerJourneyIntercept(({ canBlockProgress }) => {
    // If we're loading, or there's an error, or the block is disabled, don't block.
    // However, if loading takes too long, maybe we should? For now, let's assume allow.
    if (loading || fetchError || !config || config.enabled === false) {
      return { behavior: "allow" };
    }

    const required = config.required;
    
    // If required and empty, block.
    if (canBlockProgress && required && !currentNote) {
      return {
        behavior: "block",
        reason: "Required field is empty",
        perform: (result) => {
          if (result.behavior === "block") {
             // ensure visual feedback
             // The TextField already has logic for error prop, but we can potentially force re-render or similar if needed.
             // Our render logic uses `required && !currentNote ? error : undefined` which relies on state.
          }
        }
      };
    }

    return { behavior: "allow" };
  });

  const handleInput = (newValue) => {
    setCurrentNote(newValue);

    applyNoteChange({
      type: "updateNote",
      note: newValue,
    }).catch((err) => {
      console.error("Failed to update note:", err);
    });
  };
  
  // Debug rendering
  if (!block_id) {
      return (
          <BlockStack>
            <Text>Extension loaded. No Block ID set in settings.</Text>
          </BlockStack>
      );
  }

  if (loading) {
      return <SkeletonText />;
  }

  if (fetchError) {
      return (
          <BlockStack>
              <Text appearance="critical">Error: {fetchError}</Text>
              <Text>Block ID: {block_id}</Text>
              <Text>Check console for details.</Text>
          </BlockStack>
      );
  }

  // If the block is disabled, do not render anything
  if (config && config.enabled === false) {
    return null;
  }
  
  const label = config?.label || "Order instructions";
  const required = config?.required || false;
  const error = config?.errorMessage || "This field is required";

  return (
    <BlockStack>
        <TextField
        label={label}
        value={currentNote}
        onChange={handleInput}
        required={required}
        readonly={!!initialNote}
        error={required && !currentNote ? error : undefined}
        />
    </BlockStack>
  );
}
