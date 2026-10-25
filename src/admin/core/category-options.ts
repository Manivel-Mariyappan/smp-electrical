import { Category } from '../../app/core/models';

export interface CategoryOption {
  slug: string;
  name: string;
  group: string;
  // The category's own slug plus, for a department, the slugs of its categories.
  slugs: string[];
}

const byOrder = (a: Category, b: Category) =>
  a.displayOrder - b.displayOrder || a.name.localeCompare(b.name);

// Options for the ng-select drop-downs, grouped by department. With withDepartments the
// departments themselves can be picked too ("All Electrical"), which suits a filter.
export function categoryOptions(categories: Category[], withDepartments = false): CategoryOption[] {
  const sorted = [...categories].sort(byOrder);
  const ids = new Set(sorted.map((c) => c.id));
  const departments = sorted.filter((c) => !c.parentId || !ids.has(c.parentId));

  return departments.flatMap((dept) => {
    const children = sorted.filter((c) => c.parentId === dept.id);
    if (!children.length) {
      return [{ slug: dept.slug, name: dept.name, group: 'Other', slugs: [dept.slug] }];
    }
    const options = children.map((c) => ({
      slug: c.slug,
      name: c.name,
      group: dept.name,
      slugs: [c.slug],
    }));
    if (withDepartments) {
      options.unshift({
        slug: dept.slug,
        name: `All ${dept.name}`,
        group: dept.name,
        slugs: [dept.slug, ...children.map((c) => c.slug)],
      });
    }
    return options;
  });
}
