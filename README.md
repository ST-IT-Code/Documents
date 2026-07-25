Database structure:

sections
├── id
├── name
├── slug
├── description
└── sort_order

topics
├── id
├── section_id
├── title
├── slug
├── topic_type
├── summary
└── sort_order

content_blocks
├── id
├── topic_id
├── block_type
├── title
├── content
├── code_language
└── sort_order

Connections:
sections.id → topics.section_id
topics.id   → content_blocks.topic_id