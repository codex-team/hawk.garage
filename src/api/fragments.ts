// language=GraphQL
/**
 * Fragment represents user
 */
export const USER_FRAGMENT = `
  fragment User on User {
    id
    email
    name
    image
  }
`;
// language=GraphQL
/**
 * Fragment represents event backtrace
 */
export const EVENT_BACKTRACE = `
  fragment eventBacktrace on EventBacktraceFrame {
    file
    line
    column
    sourceCode {
      line
      content
    }
    function
    arguments
  }
`;

// language=GraphQL
/**
 * Fragment represents event fragment
 */
export const EVENT_FRAGMENT = `
  fragment Event on Event {
    id
    catcherType
    totalCount
    assignee {
      id
      name
      email
      image
    }
    groupHash
    visitedBy {
      ...User
    }
    marks {
      resolved
      starred
      ignored
    }
    timestamp
    originalTimestamp
    originalEventId
    firstSeenInRelease
    isNew
    resolvedInRelease
    regressionInRelease
    payload {
      title
      type
      release
      context
      user {
        id
        name
        url
        photo
      }
      get
      backtrace {
        ...eventBacktrace
      }
      addons
      breadcrumbs {
        timestamp
        type
        category
        message
        level
        data
      }
    }
    usersAffected
    release {
      releaseName
      commits{
        hash
        author
        title
        date
      }
    }
    taskManagerItem {
      type
      number
      url
      title
      createdBy
      createdAt
      assignee
    }
  }

  ${USER_FRAGMENT}
  ${EVENT_BACKTRACE}
`;

// language=GraphQL
/**
 * Fragment for fetching workspace with full team
 */
export const WORKSPACE_FRAGMENT_WITH_TEAM = `
  fragment WorkspaceWithTeam on Workspace {
    team {
      __typename
      ...on ConfirmedMember {
        id
        user {
          id
          email
          image
        }
        isAdmin
      }

      ...on PendingMember {
        id
        email
      }
    }
  }
`;

// language=GraphQL
/**
 * All properties of a single project notifications rule
 */
export const PROJECT_NOTIFICATIONS_RULE_FRAGMENT = `
  fragment ProjectNotificationsRule on ProjectNotificationsRule {
    id
    isEnabled
    whatToReceive
    including
    excluding
    channels {
      email {
        endpoint
        isEnabled
      }
      slack {
        endpoint
        isEnabled
      }
      loop {
        endpoint
        isEnabled
      }
      telegram {
        endpoint
        isEnabled
      }
      webhook {
        endpoint
        isEnabled
      }
    }
    threshold
    thresholdPeriod
  }
`;

export const PROJECT_NOTIFICATIONS_RULE_POINTER_FRAGMENT = `
  fragment ProjectNotificationRulePointer on ProjectNotificationRulePointer {
    id
    projectId
  }
`;

// language=GraphQL
/**
 * This fields stored in users.notifications record
 */
export const USER_NOTIFICATIONS_FRAGMENT = `
  fragment UserNotifications on UserNotificationsSettings {
    channels {
      email {
        isEnabled
        endpoint
      }
      webhook {
        isEnabled
        endpoint
      }
      webPush {
        isEnabled
        endpoint
      }
      desktopPush {
        isEnabled
        endpoint
      }
    }
    whatToReceive {
      IssueAssigning
      WeeklyDigest
      SystemMessages
    }
  }
`;

/**
 * Query fragment for workspace tariff plan
 */
// language=GraphQL
export const WORKSPACE_PLAN = `
  fragment WorkspacePlan on Workspace {
    plan {
      id
      name
      monthlyCharge
      monthlyChargeCurrency
      eventsLimit
    }
  }
`;

// language=GraphQL
/**
 * Fragment represents the impact score of the event group; spread only into queries that display it
 */
export const IMPACT_SCORE_FRAGMENT = `
  fragment EventImpactScore on Event {
    impactScore
  }
`;
