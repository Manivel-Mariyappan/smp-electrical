import { Category } from '../../app/core/models';

export interface CategoryOption {
  slug: string;
  name: string;
  group: string;
  slugs: string[];
}

const byOrder = (a: Category, b: Category) =>
  a.displayOrder - b.displayOrder || a.name.localeCompare(b.name);

// withDepartments adds an "All Electrical" style option per department (for filters)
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
