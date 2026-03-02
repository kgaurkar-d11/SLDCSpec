## Context

<!-- Background and current state -->

## Goals / Non-Goals

**Goals:**
<!-- What this design aims to achieve -->

**Non-Goals:**
<!-- What is explicitly out of scope -->

## Decisions

<!-- Key design decisions and rationale -->

## Risks / Trade-offs

<!-- Known risks and trade-offs -->

## Integration Contracts

<!-- Required for changes affecting more than one component.
     For each component-to-component boundary in scope, document the interface.
     Walk the call chain identified in the Functional Model to populate this. -->

### <!-- Caller --> → <!-- Receiver -->

**Caller sends:**
<!-- Fields, parameters, payload format sent by the caller -->

**Receiver expects:**
<!-- Expected interface, types, validation rules on the receiver side -->

**New fields added by this change:**
<!-- What's new at this boundary as a result of this change -->

## Interface Definitions

<!-- For every component boundary in scope, define the abstraction contract.
     This is the interface that callers depend on — not the implementation behind it.
     If an interface already exists in the codebase, document it here.
     If introducing a new one, define it here before any implementation tasks are written. -->

### <!-- InterfaceName (e.g., ProductRepository, StorageAdapter, EmailProvider) -->

**Purpose**: <!-- What single responsibility this interface encapsulates -->

**Methods/Operations**:
<!-- List each method with its signature and a brief description -->
- `<!-- methodName(input: Type): ReturnType -->` <!-- what this operation does -->

**Implemented by**: <!-- Which concrete adapter(s) exist or will be created (e.g., PostgresProductRepository, S3StorageAdapter) -->

**Consumed by**: <!-- Which components depend on this interface (never on the concrete adapter) -->

## Extension Points

<!-- Where can future changes plug in without modifying existing code?
     For each point: what can be swapped or added, and what contract must a new implementation satisfy.
     Leave empty if no meaningful extension points exist for this change. -->

- **<!-- Extension point name (e.g., Storage backend, Notification channel) -->**: <!-- What can be swapped or added here, and how (e.g., "implement StorageAdapter to support any cloud provider") -->
