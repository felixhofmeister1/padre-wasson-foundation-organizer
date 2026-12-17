import { Sparkles } from 'lucide-react'
import { Screen } from '../components/layout/Screen'
import { ScreenHeader } from '../components/layout/ScreenHeader'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'

export function TimelineScreen({ onSearch }: { onSearch: () => void }) {
  return (
    <Screen>
      <ScreenHeader title="Timeline" onSearch={onSearch} />
      <Card>
        <EmptyState icon={Sparkles} title="Coming up" text="This screen is being built." />
      </Card>
    </Screen>
  )
}
