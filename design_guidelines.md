# Design Guidelines: Recruiting Inbox Copilot

## Design Approach

**Selected Framework**: Material Design 3 (Productivity-focused SaaS)

**Justification**: This is a utility-focused productivity tool for professional recruiters. The application prioritizes efficiency, information density, and learnability over visual experimentation. Material Design 3 provides:
- Robust patterns for data-heavy interfaces
- Excellent component library for forms, lists, and tables
- Clear visual hierarchy for complex workflows
- Professional, trustworthy aesthetic for B2B SaaS

**Design Principles**:
- Information clarity over decoration
- Consistent, predictable interactions
- Scannable layouts with clear visual hierarchy
- Minimal cognitive load for daily operations

## Typography System

**Font Family**: Inter (via Google Fonts CDN)
- Primary: Inter (400, 500, 600, 700)
- Monospace: 'Courier New' for email addresses and thread IDs

**Type Scale**:
- Page Titles: text-3xl font-semibold (30px)
- Section Headers: text-xl font-semibold (20px)
- Card Titles: text-lg font-medium (18px)
- Body Text: text-base font-normal (16px)
- Labels/Metadata: text-sm font-medium (14px)
- Captions/Timestamps: text-xs font-normal (12px)

**Hierarchy Rules**:
- Page titles always left-aligned with action buttons right-aligned in same row
- Section headers use consistent top spacing (mt-8 first section, mt-12 subsequent)
- Data labels use font-medium weight, values use font-normal

## Layout System

**Container Strategy**:
- App shell: Full viewport with fixed sidebar navigation (256px width)
- Content area: max-w-7xl mx-auto px-6 py-8
- Modal/drawer overlays: max-w-2xl for forms, max-w-4xl for thread details

**Spacing Primitives** (Tailwind units):
- Micro spacing: 2, 3 (8px, 12px) - icon gaps, tight padding
- Component spacing: 4, 6 (16px, 24px) - card padding, form fields
- Section spacing: 8, 12 (32px, 48px) - between major sections
- Page margins: px-6, py-8 (24px horizontal, 32px vertical)

**Grid Systems**:
- Dashboard KPIs: grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6
- Thread list: Single column with full-width rows
- Settings forms: grid-cols-1 md:grid-cols-2 gap-6 for field pairs
- Activity feed: Single column timeline layout

## Core Component Library

### Navigation & Shell

**Sidebar Navigation**:
- Fixed left sidebar (w-64, h-screen)
- Logo/org name at top (h-16)
- Navigation items: px-4 py-3, rounded-lg on hover/active
- Icons: 20px (w-5 h-5) with mr-3 spacing
- Items: Dashboard, Threads, Candidates, Jobs, Settings, Activity

**Top Bar**:
- Fixed top bar (h-16) with max-w-7xl container
- Breadcrumbs on left (text-sm with chevron separators)
- User menu + notifications on right
- Inbox selector dropdown (when multiple inboxes exist)

### Data Display Components

**Thread List Item**:
- Full-width row with hover state (rounded-lg)
- Left: Avatar/icon (40px circle)
- Middle: Flex-grow content area
  - Subject line (text-base font-medium, truncate)
  - Preview text (text-sm, truncate to 1 line)
  - Metadata row: from email, timestamp, inbox name (text-xs)
- Right: Label chips (inline-flex gap-2) + score badge if candidate
- Padding: px-4 py-3

**Candidate Profile Card**:
- Border-l-4 accent strip on left edge
- Grid layout: Personal info (name, email, phone) on left, Links (LinkedIn, GitHub) on right
- Skills section: Flex-wrap chip layout with max 10 visible
- Score display: Large number (text-4xl) with "out of 100" caption
- Current role and years experience in single row

**Activity Feed Item**:
- Timeline dot connector on left (absolute positioning)
- Timestamp above (text-xs)
- Action description (text-sm font-medium)
- Details/metadata (text-sm)
- Agent badge/icon
- Padding: pl-10 pr-4 py-4

**Job Description Card**:
- Two-column layout for must-have vs nice-to-have
- Title and description at top (full width)
- Skills as chips in each column
- Edit/Delete actions in top-right corner
- Border and subtle shadow for elevation

### Forms & Inputs

**Text Input Fields**:
- Label above (text-sm font-medium mb-2)
- Input: px-4 py-3, rounded-lg, border
- Helper text below (text-xs)
- Error state: border accent change + error message

**Multi-line Text (Templates)**:
- Larger height (min-h-32)
- Monospace font for email templates
- Character counter in bottom-right

**Dropdown/Select**:
- Same styling as text input
- Chevron icon on right
- Dropdown menu: absolute positioning, max-h-60 overflow-y-auto

**Chip/Tag Component**:
- Inline-flex with rounded-full
- px-3 py-1, text-xs font-medium
- Removable chips: × button on right (clickable)
- Label chips: Non-interactive, different visual treatment per label type

### Buttons & Actions

**Primary Button**:
- px-6 py-3, rounded-lg
- text-base font-medium
- Use for primary CTAs (Create Inbox, Save Settings, Send Reply)

**Secondary Button**:
- Same sizing as primary
- Border variant (border-2)
- Use for cancel, secondary actions

**Icon Button**:
- Square (w-10 h-10), rounded-lg
- Icon centered (20px)
- Use in top bar, list item actions

**Button Groups**:
- Inline-flex gap-3
- Right-aligned for form actions
- Left-aligned for bulk actions above lists

### Modals & Overlays

**Modal Dialog**:
- Centered overlay with backdrop (backdrop-blur-sm)
- max-w-2xl for forms, max-w-4xl for complex content
- Padding: p-6
- Header: text-xl font-semibold mb-6
- Footer: Button group (right-aligned)

**Drawer (Thread Details)**:
- Fixed right panel (w-full md:w-2/3 lg:w-1/2)
- Slides in from right
- Header: Sticky with close button
- Content: Scrollable body
- Footer: Sticky action bar

## Page-Specific Layouts

### Dashboard
- KPI cards grid (4 columns on desktop, 2 on tablet, 1 on mobile)
- Each card: p-6, rounded-lg, border
- Large number (text-3xl font-bold) with label below
- Small chart or sparkline where applicable
- Activity feed preview: Show 5 most recent items with "View All" link

### Threads Page
- Filters bar: Sticky at top (py-4)
  - Label chips (inline-flex gap-2, flex-wrap)
  - Search input (max-w-sm)
  - Date range picker
- Thread list: Full-width, divide-y divider between items
- Empty state: Centered illustration + text + CTA button
- Pagination: Bottom-right (text-sm with prev/next buttons)

### Thread Details (Drawer)
- Sticky header: Subject, labels, score badge
- Message list: Divide-y, each message shows sender, timestamp, body
- Candidate card: Inserted between messages if extracted
- Action buttons: Sticky footer (Send Ack, Mark Needs Human, etc.)
- Reply composer: Expandable at bottom

### Settings Pages
- Tabs navigation: Horizontal tabs (Inboxes, Agents, Templates, Account)
- Form sections: Each section has heading (text-lg font-semibold mb-4)
- Two-column grid for related fields
- Save button: Fixed at bottom or top-right of each section

### Job Descriptions Manager
- Table/grid hybrid: Each JD as a card in grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Create button: Top-right floating action button or inline header button
- Edit form: Modal with two-column layout (must-have | nice-to-have)
- Skill input: Tags input with autocomplete dropdown

### Activity Feed (Full Page)
- Infinite scroll or paginated
- Timeline visualization with connecting line
- Filter options at top: Agent type, event type, date range
- Export button (top-right) for audit purposes

## Spacing & Rhythm

**Vertical Rhythm**:
- Page top padding: py-8
- Between major sections: space-y-12
- Between form fields: space-y-6
- Between list items: Natural with divide-y (no manual spacing)

**Horizontal Rhythm**:
- Page side padding: px-6
- Card internal padding: p-6 (standard), p-4 (compact)
- Form fields: Full width within container, max-w-xl for single-column forms
- Gap between inline elements: gap-3 (standard), gap-2 (tight)

## Accessibility & Interaction

**Focus States**:
- 2px outline with offset on all interactive elements
- Keyboard navigation: Tab order follows visual hierarchy

**Loading States**:
- Skeleton screens for list items (shimmer effect)
- Spinner for button actions (inline, replacing text)
- Progress bar for background operations (fixed top)

**Feedback**:
- Toast notifications: Fixed top-right, auto-dismiss after 5s
- Inline validation messages below fields
- Confirmation modals for destructive actions

**Responsive Breakpoints**:
- Mobile: < 768px (sidebar collapses to hamburger)
- Tablet: 768px - 1024px (2-column grids)
- Desktop: > 1024px (full multi-column layouts)

## Animation Guidelines

Use animations extremely sparingly:
- Drawer slide-in: 300ms ease-out
- Modal fade-in: 200ms ease
- Dropdown expand: 150ms ease
- NO scroll-triggered animations
- NO parallax effects
- NO hover transform animations (only opacity/background changes)