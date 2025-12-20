import MermaidDiagram from "@/components/MermaidDiagram";

export default function ReportsPage() {
    const erDiagram = `
    erDiagram
        User ||--o{ Order : places
        User ||--o{ CartItem : has
        User ||--o{ Review : writes
        Product ||--o{ CartItem : in
        Product ||--o{ OrderItem : in
        Product ||--o{ Review : has
        Category ||--o{ Product : contains
        Order ||--o{ OrderItem : contains
        
        User {
            string id PK
            string email
            string name
            string role
        }

        Product {
            string id PK
            string name
            decimal price
            string category FK
            int stockQuantity
        }

        Category {
            string id PK
            string name
        }

        Order {
            string id PK
            string userId FK
            decimal total
            string status
            string paymentStatus
            json shippingAddress
        }

        OrderItem {
            string id PK
            string orderId FK
            string productId FK
            int quantity
            decimal price
        }

        CartItem {
            string id PK
            string userId FK
            string productId FK
            int quantity
        }

        Review {
            string id PK
            string userId FK
            string productId FK
            int rating
            string comment
        }
  `;

    // Gantt chart is OK per user feedback
    const ganttChart = `
    gantt
        title Project Development Timeline
        dateFormat  YYYY-MM-DD
        axisFormat  %b %d
        
        section Planning
        Requirements Analysis   :done, a1, 2025-11-01, 5d
        Database Design         :done, a2, after a1, 3d
        
        section Implementation
        Authentication          :done, 2025-11-10, 5d
        Product Catalog         :done, 5d
        Shopping Cart           :done, 5d
        Checkout Simplification :done, 2025-12-15, 2d
        Esewa Integration       :done, 2d
        Khalti Integration      :done, 2d
        Admin Dashboard         :done, 2025-12-20, 1d
        
        section Verification
        Testing & Bug Fixes     :active, 2d
        Documentation           :active, 2d
  `;

    // Sequence diagram is OK per user feedback
    const sequenceDiagram = `
    sequenceDiagram
        actor User
        participant Frontend
        participant API
        participant DB
        participant Esewa
        
        User->>Frontend: Select "Esewa" & Click Pay
        Frontend->>API: POST /api/payment/esewa
        API->>DB: Fetch Order & Calculate Total
        API->>API: Generate HMAC Signature
        API-->>Frontend: Return Form Data & URL
        Frontend->>Esewa: Auto-Submit Hidden Form
        note right of Frontend: Redirects User
        User->>Esewa: Enter Credentials & Pay
        Esewa->>API: GET /api/payment/callback/esewa
        API->>API: Verify Signature
        alt Signature Valid
            API->>DB: Update Order (PAID)
            API-->>Frontend: Redirect /checkout/success
            Frontend-->>User: Show Confirmation
        else Signature Invalid
            API-->>Frontend: Redirect /checkout/failed
            Frontend-->>User: Show Error
        end
  `;

    const archDiagram = `
    graph TD
        Client[Client Browser]
        
        subgraph "Application Layer (Next.js)"
            Router[App Router]
            Auth[Auth Context]
            Pages[Page Components]
            API[API Handlers]
        end
        
        subgraph "Data Layer"
            Prisma[Prisma ORM]
            DB[(PostgreSQL)]
        end
        
        subgraph "External Services"
            Esewa[Esewa Payment]
            Khalti[Khalti Payment]
        end
        
        Client -->|HTTP/HTTPS| Router
        Router --> Pages
        Pages -->|Client-Side Fetch| API
        Pages -->|React Context| Auth
        
        API -->|Query/Mutate| Prisma
        Prisma -->|SQL| DB
        
        API -->|Redirect/Callback| Esewa
        API -->|Redirect/Callback| Khalti
  `;

    const detailedDesign = `
    classDiagram
        class OrderController {
            +POST createOrder()
            +GET getOrders()
        }
        
        class PaymentController {
            +POST initiateEsewa()
            +POST initiateKhalti()
            +GET callbackEsewa()
            +GET callbackKhalti()
        }
        
        class CartController {
            +GET getCart()
            +POST addToCart()
            +PUT updateQuantity()
            +DELETE removeItem()
        }
        
        class PrismaClient {
            +order
            +product
            +user
            +cartItem
        }
        
        class PaymentUtils {
            +generateEsewaSignature()
            +verifyKhaltiPayment()
        }
        
        OrderController ..> PrismaClient : uses
        PaymentController ..> PrismaClient : uses
        PaymentController ..> PaymentUtils : uses
        CartController ..> PrismaClient : uses
  `;

    const stateDiagram = `
    stateDiagram-v2
        [*] --> PENDING
        PENDING --> CONFIRMED : Payment Verified
        PENDING --> CANCELLED : Timeout/User Cancel
        CONFIRMED --> PROCESSING : Admin Approved
        PROCESSING --> SHIPPED : Courier Picked Up
        SHIPPED --> DELIVERED : Customer Received
        CONFIRMED --> REFUNDED : Admin Refunded
        DELIVERED --> [*]
  `;

    // Use Case Diagram - Simplified & Corrected Syntax
    // Note: 'usecaseDiagram' type isn't standard in older mermaid versions, usually it's just 'graph' or specific block.
    // But recent versions support 'usecaseDiagram' keyword specifically if configured.
    // Standard workaround if strict syntax fails: class diagram or flowchart style.
    // Let's use the 'graph TD' with specific shapes if usecaseDiagram fails, but first try standard structure.
    // Actually, standard is:
    // usecaseDiagram
    // actor "Alice" as A

    const useCaseDiagram = `
    graph LR
      User((User))
      Admin((Admin))
      
      subgraph System [E-Commerce System]
          ViewProds(View Products)
          AddToCart(Add to Cart)
          Checkout(Checkout)
          Payment(Make Payment)
          ViewOrders(View Orders)
          ManageOrders(Manage Orders)
          Login(Login/Register)
      end
      
      User --> ViewProds
      User --> AddToCart
      User --> Checkout
      User --> Payment
      User --> ViewOrders
      User --> Login
      
      Admin --> ManageOrders
      Admin --> Login
      
      Checkout -.-> Payment : include
      Checkout -.-> Login : include
      
      style User fill:#f9f,stroke:#333
      style Admin fill:#9ff,stroke:#333
      style System fill:#fff,stroke:#333,stroke-width:2px
  `;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto space-y-12">
                <div className="text-center">
                    <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white">Software Engineering Reports</h1>
                    <p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
                        System documentation and architectural diagrams
                    </p>
                </div>

                <MermaidDiagram
                    id="er-diagram"
                    title="Entity-Relationship (ER) Diagram"
                    code={erDiagram}
                />

                <MermaidDiagram
                    id="detailed-design"
                    title="Detailed Design (Class Diagram)"
                    code={detailedDesign}
                />

                <MermaidDiagram
                    id="arch-diagram"
                    title="System Architecture"
                    code={archDiagram}
                />

                <MermaidDiagram
                    id="use-case-diagram"
                    title="Use Case Diagram"
                    code={useCaseDiagram}
                />

                <MermaidDiagram
                    id="gantt-chart"
                    title="Project Gantt Chart"
                    code={ganttChart}
                />

                <MermaidDiagram
                    id="seq-diagram"
                    title="Payment Sequence Diagram"
                    code={sequenceDiagram}
                />

                <MermaidDiagram
                    id="state-diagram"
                    title="Order Lifecycle State Diagram"
                    code={stateDiagram}
                />
            </div>
        </div>
    );
}
