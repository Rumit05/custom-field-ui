import { useEffect } from "react";
import { useFetcher, useLoaderData, useNavigate, Link } from "react-router";
import { Page, Layout, BlockStack, Card, Text, Button, Box, InlineGrid, IndexTable, Badge, Icon } from "@shopify/polaris";
import { TextIcon, ChatIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";

import { getBlocksFromAdmin } from "../models/metafield.server";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);

  return {
    blocks: await getBlocksFromAdmin(admin)
  };
};

export default function Index() {
  const fetcher = useFetcher();
  const shopify = useAppBridge();
  const loaderData = useLoaderData();
  const nav = useNavigate();

  return (
    <Page title="Select customization">
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
                <Text as="h2" variant="headingSm">Search customizations</Text>
                <InlineGrid columns={{ xs: 1, sm: 2, md: 3 }} gap="400">
                    <Box
                        padding="400"
                        borderWidth="025"
                        borderRadius="200"
                        borderColor="border"
                    >
                        <BlockStack gap="400" align="center">
                            <Box background="bg-surface-secondary" padding="500" borderRadius="200" width="100%">
                                <BlockStack align="center" inlineAlign="center">
                                    <div style={{ width: "30px", height: "30px" }}>
                                        <Icon source={TextIcon} tone="base" />
                                    </div>
                                </BlockStack>
                            </Box>
                            <BlockStack gap="200">
                                <Text as="h3" variant="headingMd">Text field</Text>
                                <Text as="p" tone="subdued">Capture customer input with a text field.</Text>
                            </BlockStack>
                            <Button variant="primary" fullWidth onClick={() => nav("/app/create-text-field")}>
                                Select
                            </Button>
                        </BlockStack>
                    </Box>

                    <Box
                        padding="400"
                        borderWidth="025"
                        borderRadius="200"
                        borderColor="border"
                    >
                        <BlockStack gap="400" align="center">
                            <Box background="bg-surface-secondary" padding="500" borderRadius="200" width="100%">
                                <BlockStack align="center" inlineAlign="center">
                                    <div style={{ width: "30px", height: "30px" }}>
                                        <Icon source={ChatIcon} tone="base" />
                                    </div>
                                </BlockStack>
                            </Box>
                            <BlockStack gap="200">
                                <Text as="h3" variant="headingMd">Text area</Text>
                                <Text as="p" tone="subdued">Capture customer input with a text area.</Text>
                            </BlockStack>
                            <Button fullWidth onClick={() => shopify.toast.show("Coming soon")}>
                                Select
                            </Button>
                        </BlockStack>
                    </Box>
                </InlineGrid>
            </BlockStack>
          </Card>
        </Layout.Section>
          
        {loaderData?.blocks?.length > 0 && (
        <Layout.Section>
            <Card>
            <IndexTable
                resourceName={{
                    singular: 'block',
                    plural: 'blocks',
                }}
                itemCount={loaderData.blocks.length}
                headings={[
                    { title: 'ID' },
                    { title: 'Name' },
                    { title: 'Status' },
                    { title: 'Type' },
                    { title: 'Updated at' },
                ]}
                selectable={false}
            >
                {loaderData.blocks.map((block, index) => (
                <IndexTable.Row id={block.id} key={block.id} position={index}>
                    <IndexTable.Cell>
                    <Text fontWeight="bold" as="span">{block.id}</Text>
                    </IndexTable.Cell>
                    <IndexTable.Cell>
                      <Link to={`/app/block/${block.id}`}>
                        <Text fontWeight="bold" as="span">{block.title}</Text>
                      </Link>
                    </IndexTable.Cell>
                    <IndexTable.Cell>
                         <Badge tone={block.enabled ? "success" : undefined}>{block.enabled ? "Enabled" : "Disabled"}</Badge>
                    </IndexTable.Cell>
                    <IndexTable.Cell>Text input</IndexTable.Cell>
                    <IndexTable.Cell>{new Date(block.createdAt).toLocaleDateString()}</IndexTable.Cell>
                </IndexTable.Row>
                ))}
            </IndexTable>
            </Card>
        </Layout.Section>
        )}
      </Layout>
    </Page>
  );
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
